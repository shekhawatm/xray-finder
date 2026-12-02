/* Sourcing Hub shared layer: one team data store for every tool page, plus the suite navigation.
 *
 * Data lives in the artifact's `db` (shared, live) when the viewer can use it. Where `db` isn't available
 * (a local preview, a signed-out visitor) the same API falls back to this browser's storage, so every page
 * still works; the nav says which one is in use.
 *
 * Collections (all top-level, one document per item):
 *   roles/<id>     a role: name, team, hm, loc, rec (user id), opened (YYYY-MM-DD), target, weekly, goal, status,
 *                  jd, must, nice, breakers, intake, sources[], companies[], reviewedByWeek{ "YYYY-Www": n }, ex
 *   people/<id>    a person: name, url, src, head, company, note, stars, roleId, stage, wait, next, due, touched,
 *                  ats, addedBy, ex
 *   activity/<roleId>  { items: [{t, m, k, by}] } newest first, capped, one document per role
 *   updates/<id>   a team message from Slack or Notion: t, channel, author, roleId, title, text, link
 *   roles also carry tracker{health, owner, deadline, priority, inInterviews, atOffer, check, stands, next, why} from the open roles tracker
 *   searches/<id>  a saved search from X-Ray Finder or Boolean Search Stringer: tool, name, payload, by, at
 */
(() => {
  'use strict';
  const COLS = ['roles', 'people', 'activity', 'searches', 'updates'];
  const STAGES = [
    ['found', 'Found', '--s1'], ['contacted', 'Contacted', '--s2'], ['replied', 'Replied', '--s3'],
    ['screen', 'Screening', '--s4'], ['submitted', 'With hiring team', '--s5'], ['interview', 'Interviewing', '--s6'],
    ['offer', 'Offer', '--s7'], ['hired', 'Hired', '--s6'], ['closed', 'Not a fit', '--s8']
  ];
  const DAY = 864e5;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const sod = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const weekKey = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7); const w1 = new Date(d.getFullYear(), 0, 4); return d.getFullYear() + '-W' + String(1 + Math.round(((d - w1) / DAY - 3 + (w1.getDay() + 6) % 7) / 7)).padStart(2, '0'); };

  const state = {roles: [], people: [], activity: {}, searches: [], updates: [], loaded: {}, mode: 'loading', me: null, canWrite: null, note: ''};
  const subs = new Set();
  let emitT = null;
  function emit() { clearTimeout(emitT); emitT = setTimeout(() => { subs.forEach(fn => { try { fn(state); } catch (e) { console.error(e); } }); renderStatus(); }, 0); }

  /* ---------- backends ---------- */
  let db = null, user = null;
  const LKEY = 'hub.v1.';
  const local = {
    read(col) { try { return JSON.parse(localStorage.getItem(LKEY + col) || '{}'); } catch { return {}; } },
    write(col, map) { try { localStorage.setItem(LKEY + col, JSON.stringify(map)); } catch {} try { bc && bc.postMessage(col); } catch {} },
  };
  let bc = null;
  function applyCol(col, map) {
    if (col === 'activity') state.activity = Object.fromEntries(Object.entries(map).map(([k, v]) => [k, v.items || []]));
    // A due date bulk-filled at import (dueEst) is only an estimate: pages treat it as "no date yet" so it never shows as overdue.
    else if (col === 'people') state.people = Object.entries(map).map(([id, v]) => (v.dueEst ? {...v, id, due: null} : {...v, id}));
    else state[col] = Object.entries(map).map(([id, v]) => ({...v, id}));
    state.loaded[col] = true;
  }
  function startLocal(reason) {
    state.mode = 'local'; state.note = reason || '';
    COLS.forEach(c => applyCol(c, local.read(c)));
    try { bc = new BroadcastChannel('sourcing-hub'); bc.onmessage = e => { if (COLS.includes(e.data)) { applyCol(e.data, local.read(e.data)); emit(); } }; } catch {}
    window.addEventListener('storage', e => { const c = (e.key || '').replace(LKEY, ''); if (COLS.includes(c)) { applyCol(c, local.read(c)); emit(); } });
    emit();
  }
  function startShared() {
    state.mode = 'loading';
    const timer = setTimeout(() => { if (state.mode === 'loading') { state.note = 'The team data can’t be reached yet. Showing what’s loaded so far.'; emit(); } }, 10000);
    let firstLive = 0;
    COLS.forEach(col => {
      db.collection(col).onSnapshot(snap => {
        const map = {}; snap.docs.forEach(d => { map[d.id] = d.data(); });
        applyCol(col, map);
        if (!snap.metadata.fromCache && !state['live_' + col]) { state['live_' + col] = true; firstLive++; }
        if (firstLive >= COLS.length && state.mode !== 'shared') { state.mode = 'shared'; state.note = ''; clearTimeout(timer); }
        emit();
      }, err => {
        clearTimeout(timer);
        if (err && err.code === 'revoked') { state.mode = 'readonly'; state.note = 'Access to the team data changed. Reload to continue.'; }
        else { state.note = 'Live updates stopped. Reload the page to reconnect.'; }
        emit();
      });
    });
  }
  const ready = (async () => {
    try {
      if (window.claude && typeof window.claude.use === 'function') {
        [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      }
    } catch { db = null; }
    if (user) { try { state.me = await user.id(); state.canWrite = await user.can('data.write'); } catch {} }
    if (db) startShared(); else startLocal(window.claude ? 'Sign in to share data with your team.' : '');
  })();

  /* ---------- writes: one at a time per document ---------- */
  const queues = {};
  function enqueue(path, fn) { const p = (queues[path] || Promise.resolve()).then(fn, fn); queues[path] = p.catch(() => {}); return p; }
  function localPut(col, id, data, merge) {
    const map = local.read(col);
    map[id] = merge ? deepMerge(map[id] || {}, data) : data;
    local.write(col, map); applyCol(col, map); emit();
  }
  function deepMerge(a, b) { const o = {...a}; Object.entries(b).forEach(([k, v]) => { o[k] = v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k]) ? deepMerge(a[k], v) : v; }); return o; }
  function clean(o) { return JSON.parse(JSON.stringify(o)); }
  function onWriteError(e) {
    if (e && e.code === 'invalid_argument' && state.mode === 'shared') { state.canWrite = false; state.note = 'You can view this hub but not change it. Ask the owner for Contributor access.'; emit(); }
    else if (e && e.code === 'quota_exceeded') { state.note = 'The team store is full. Remove old roles or people to add more.'; emit(); }
    throw e;
  }
  async function retryOnce(fn) { try { return await fn(); } catch (e) { if (e && e.code === 'unavailable') { await new Promise(r => setTimeout(r, 400 + Math.random() * 600)); return fn(); } throw e; } }
  const Hub = {
    state, STAGES, DAY, uid, sod, weekKey, ready,
    on(fn) { subs.add(fn); if (state.mode !== 'loading' || Object.keys(state.loaded).length) setTimeout(() => fn(state), 0); return () => subs.delete(fn); },
    get shared() { return state.mode === 'shared'; },
    put(col, id, data) {
      data = clean(data); const path = col + '/' + id;
      if (col === 'people' && data && data.due != null) data.dueEst = false;   // a date someone sets is a real date
      if (!db) { localPut(col, id, data, false); return Promise.resolve(); }
      return enqueue(path, () => retryOnce(() => db.doc(path).set(data))).catch(onWriteError);
    },
    patch(col, id, data) {
      data = clean(data); const path = col + '/' + id;
      if (col === 'people' && data && data.due != null) data.dueEst = false;   // a date someone sets is a real date
      if (!db) { localPut(col, id, data, true); return Promise.resolve(); }
      const exists = col === 'activity' ? !!state.activity[id] : state[col].some(x => x.id === id);
      return enqueue(path, () => retryOnce(() => exists ? db.doc(path).update(data) : db.doc(path).set(data))).catch(onWriteError);
    },
    remove(col, id) {
      const path = col + '/' + id;
      if (!db) { const map = local.read(col); delete map[id]; local.write(col, map); applyCol(col, map); emit(); return Promise.resolve(); }
      return enqueue(path, () => retryOnce(() => db.doc(path).delete())).catch(onWriteError);
    },
    role(id) { return state.roles.find(r => r.id === id); },
    person(id) { return state.people.find(p => p.id === id); },
    /* the tracker's own status wins over the computed guess when a role came from the open roles tracker */
    trackerHealth(r) {
      const t = r && r.tracker; if (!t || !t.health) return null;
      const m = {'Behind': ['bad', '!'], 'At risk': ['warn', '~'], 'On track': ['good', '✓'], 'Filled': ['done', '✓'], 'On hold': ['idle', '‖'], 'Not started': ['idle', '○']}[t.health];
      return m ? {k: m[0], ico: m[1], lab: t.health, why: t.why || ''} : null;
    },
    stageLabel: k => (STAGES.find(s => s[0] === k) || [, k])[1],
    stageColor: k => (STAGES.find(s => s[0] === k) || [, , '--s1'])[2],
    /* activity: newest first, one document per role, capped so it can't grow without bound */
    log(roleId, m, k = 'auto') {
      if (!roleId) return Promise.resolve();
      const items = [{t: Date.now(), m: String(m).slice(0, 400), k, by: state.me || null}, ...(state.activity[roleId] || [])].slice(0, 150);
      state.activity[roleId] = items; emit();
      return Hub.put('activity', roleId, {items}).catch(() => {});
    },
    /* profiles reviewed this week, kept per role so the report can draw a weekly trend */
    countReviewed(roleId, delta) {
      const r = Hub.role(roleId); if (!r || !delta) return Promise.resolve();
      const wk = weekKey(); const byWeek = {...(r.reviewedByWeek || {})};
      byWeek[wk] = Math.max(0, (byWeek[wk] || 0) + delta);
      return Hub.patch('roles', roleId, {reviewedByWeek: byWeek});
    },
    async names(ids) {
      const out = {}; ids = [...new Set(ids.filter(Boolean))];
      if (user && ids.length) { try { const ps = await user.profiles(ids); ids.forEach(i => { out[i] = (ps[i] && ps[i].name) || ''; }); } catch {} }
      return out;
    },
    newRole(fields) {
      const id = uid();
      const r = Object.assign({name: 'New role', team: '', hm: '', loc: '', rec: state.me, opened: new Date().toISOString().slice(0, 10), target: 1, weekly: 50, goal: 300, status: 'open', jd: '', must: '', nice: '', breakers: '', intake: '',
        sources: ['LinkedIn Recruiter', 'Google X-ray (LinkedIn)', 'Referrals', 'ATS rediscovery', 'GitHub', 'Dribbble / Behance', 'Wellfound', 'Communities and Slack groups'].map(n => ({id: uid(), name: n, st: 'ns', rv: 0, note: ''})),
        companies: [], reviewedByWeek: {}, created: Date.now()}, fields || {});
      return Hub.put('roles', id, r).then(() => { Hub.log(id, 'Opened the role'); return id; });
    },
    addPerson(fields) {
      const id = uid();
      const p = Object.assign({name: 'New person', url: '', src: '', head: '', company: '', note: '', stars: 0, roleId: '', stage: 'found', wait: 'me', next: 'Reach out', due: sod() + DAY + 10 * 36e5, touched: Date.now(), ats: null, addedBy: state.me}, fields || {});
      return Hub.put('people', id, p).then(() => id);
    },
    nameFromUrl(u) {
      const m = u.match(/linkedin\.com\/in\/([^/?#]+)/) || u.match(/(?:github\.com|dribbble\.com|behance\.net|x\.com|twitter\.com|kaggle\.com)\/@?([^/?#]+)\/?$/) || u.match(/wellfound\.com\/u\/([^/?#]+)/) || u.match(/medium\.com\/@([^/?#]+)/);
      if (!m) return '';
      return decodeURIComponent(m[1]).replace(/-[a-z0-9]{6,}$/i, '').split(/[-_.]/).filter(w => w && !/^\d+$/.test(w)).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
    },
    srcFromUrl(u) {
      const S = [[/linkedin\.com/, 'LinkedIn'], [/github\.com/, 'GitHub'], [/stackoverflow\.com/, 'Stack Overflow'], [/dribbble\.com/, 'Dribbble'], [/behance\.net/, 'Behance'], [/wellfound\.com|angel\.co/, 'Wellfound'], [/x\.com|twitter\.com/, 'X'], [/kaggle\.com/, 'Kaggle'], [/medium\.com/, 'Medium']];
      return (S.find(([r]) => r.test(u)) || [, ''])[1];
    },
    safeUrl: u => /^https:\/\//i.test(u || '') ? u : (/^http:\/\//i.test(u || '') ? u : ''),
  };

  /* ---------- sample data, only on request ---------- */
  Hub.loadSample = async function () {
    const n = Date.now(), d = k => sod() + k * DAY + 10 * 36e5, wk = k => weekKey(n - k * 7 * DAY);
    const R = async (f, people) => {
      const id = await Hub.newRole(Object.assign({ex: true, rec: state.me}, f));
      for (const p of people) await Hub.addPerson(Object.assign({ex: true, roleId: id}, p));
      return id;
    };
    const P = (name, stage, wait, next, due, touched, src, ats, company, head) => ({name, stage, wait, next, due: d(due), touched: n - touched * DAY, src, ats, company: company || '', head: head || ''});
    await R({name: 'Senior Product Designer · LATAM', team: 'Design', hm: 'Ana (Head of Design)', loc: 'Remote, LATAM', opened: new Date(n - 18 * DAY).toISOString().slice(0, 10), target: 2, weekly: 60, goal: 400,
      jd: 'We are hiring a Senior Product Designer to own the end-to-end experience of our mobile app.', must: '5+ years in product design\nShipped mobile apps\nFigma and design systems', nice: 'Fintech or marketplace\nPortuguese or Spanish', breakers: 'Agency-only background',
      sources: [['LinkedIn Recruiter', 'ip', 140], ['Google X-ray (LinkedIn)', 'ex', 85], ['Referrals', 'ip', 6], ['ATS rediscovery', 'ex', 22], ['Dribbble / Behance', 'ip', 48], ['Wellfound', 'ns', 0]].map(([name, st, rv]) => ({id: uid(), name, st, rv, note: ''})),
      companies: [['Nubank', 'A', 'ex', 9], ['Mercado Libre', 'A', 'ip', 6], ['Rappi', 'B', 'ip', 3], ['Stone', 'B', 'ns', 0]].map(([name, tier, st, found]) => ({id: uid(), name, tier, st, found, why: ''})),
      reviewedByWeek: {[wk(2)]: 96, [wk(1)]: 118, [wk(0)]: 87}},
      [P('Camila Rocha', 'screen', 'me', 'Write screen notes', 0, 1, 'LinkedIn', 'screen', 'Nubank', 'Senior Product Designer · design systems'),
       P('Mateo Fernández', 'replied', 'me', 'Book a screen', -2, 3, 'Referral', 'contacted', 'Mercado Libre'),
       P('Lucía Herrera', 'contacted', 'cand', 'Follow up', -1, 6, 'Behance', 'contacted', 'Rappi'),
       P('Bruno Lima', 'submitted', 'team', 'Ask Ana for feedback', -3, 5, 'LinkedIn', 'submitted', 'Nubank'),
       P('Valentina Cruz', 'found', 'me', 'Reach out', 0, 0, 'Dribbble', null)]);
    await R({name: 'Senior Backend Engineer · EU', team: 'Engineering', hm: 'Tom (Eng Manager)', loc: 'Remote, EU', opened: new Date(n - 34 * DAY).toISOString().slice(0, 10), target: 3, weekly: 80, goal: 600,
      sources: [['LinkedIn Recruiter', 'ip', 180], ['GitHub', 'ip', 110], ['Referrals', 'ns', 0], ['Stack Overflow', 'ex', 72]].map(([name, st, rv]) => ({id: uid(), name, st, rv, note: ''})),
      companies: [['Adyen', 'A', 'ip', 7], ['Stripe', 'A', 'ns', 0], ['Mollie', 'B', 'ip', 4]].map(([name, tier, st, found]) => ({id: uid(), name, tier, st, found, why: ''})),
      reviewedByWeek: {[wk(4)]: 72, [wk(3)]: 80, [wk(2)]: 64, [wk(1)]: 71, [wk(0)]: 75}},
      [P('Priya Raman', 'interview', 'team', 'Collect interview feedback', 1, 2, 'LinkedIn', 'interview', 'Adyen'),
       P('Diego Alvarez', 'contacted', 'cand', 'Try another channel', 0, 4, 'GitHub', null),
       P('Hannah Okafor', 'offer', 'cand', 'Check in on the offer', 2, 1, 'Referral', 'offer'),
       P('Tomasz Nowak', 'screen', 'me', 'Submit to hiring team', 0, 2, 'Stack Overflow', 'replied')]);
    await R({name: 'Data Engineer · Remote', team: 'Data', hm: 'Lena (Head of Data)', loc: 'Remote', opened: new Date(n - 26 * DAY).toISOString().slice(0, 10), target: 1, weekly: 60, goal: 300,
      sources: [['LinkedIn Recruiter', 'ex', 120], ['Google X-ray (LinkedIn)', 'ex', 60], ['Kaggle', 'ip', 40], ['Referrals', 'ns', 0]].map(([name, st, rv]) => ({id: uid(), name, st, rv, note: ''})),
      companies: [], reviewedByWeek: {[wk(3)]: 60, [wk(2)]: 66, [wk(1)]: 62, [wk(0)]: 30}},
      [P('Sofia Marques', 'replied', 'me', 'Send role details', 1, 1, 'LinkedIn', 'replied'),
       P('Ioana Popescu', 'submitted', 'team', 'Chase the hiring manager', -5, 9, 'LinkedIn', 'submitted'),
       P('Kwame Mensah', 'contacted', 'cand', 'Follow up', 4, 3, 'Wellfound', 'contacted'),
       P('Ana Souza', 'contacted', 'cand', 'Follow up', 6, 20, 'LinkedIn', 'contacted')]);
  };
  Hub.clearSample = async function () {
    const roles = state.roles.filter(r => r.ex).map(r => r.id), people = state.people.filter(p => p.ex).map(p => p.id);
    for (const id of people) await Hub.remove('people', id);
    for (const id of roles) { await Hub.remove('roles', id); await Hub.remove('activity', id); }
  };

  /* ---------- suite navigation ---------- */
  const PAGES = [['index.html', 'Home'], ['dashboard.html', 'Dashboard'], ['roles.html', 'Open roles'], ['xray.html', 'X-Ray Finder'], ['stringer.html', 'Stringer'], ['talent.html', 'Talent Search'], ['desk.html', 'Sourcing Desk'], ['workbench.html', 'Workbench'], ['report.html', 'Report']];
  const here = (location.pathname.split('/').pop() || 'index.html') || 'index.html';
  /* one icon set for the whole suite: 24px grid, 1.6 stroke, round caps */
  const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICONS = {
    home: svg('<path d="M4 10.5 12 4l8 6.5V20H4z"/><path d="M10 20v-5h4v5"/>'),
    dash: svg('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="4" rx="1.5"/><rect x="13" y="10" width="7" height="10" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/>'),
    roles: svg('<rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 12.5h17"/>'),
    report: svg('<path d="M4 20h16"/><path d="M7 16.5V11M12 16.5V6.5M17 16.5v-4"/>'),
    xray: svg('<circle cx="10.5" cy="10.5" r="6"/><path d="m20 20-5-5"/><path d="M10.5 7.5v6M7.5 10.5h6"/>'),
    stringer: svg('<path d="M8 4.5c-2 0-2.5 1-2.5 2.5v2.5c0 1-.7 2-2 2.5 1.3.5 2 1.5 2 2.5V17c0 1.5.5 2.5 2.5 2.5M16 4.5c2 0 2.5 1 2.5 2.5v2.5c0 1 .7 2 2 2.5-1.3.5-2 1.5-2 2.5V17c0 1.5-.5 2.5-2.5 2.5"/>'),
    talent: svg('<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.5c.7-3.1 2.9-4.8 5.5-4.8s4.8 1.7 5.5 4.8"/><path d="M15.5 5.3a3.2 3.2 0 0 1 0 6.4M17.5 14.9c1.6.6 2.6 2.2 3 4.6"/>'),
    desk: svg('<path d="M4 6.5A1.5 1.5 0 0 1 5.5 5H10l2 2.5h6.5A1.5 1.5 0 0 1 20 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z"/>'),
    wb: svg('<rect x="4" y="4" width="4.5" height="16" rx="1.2"/><rect x="10" y="4" width="4.5" height="11" rx="1.2"/><rect x="16" y="4" width="4" height="7" rx="1.2"/>'),
    tools: svg('<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><path d="M16.75 13.5v6.5M13.5 16.75H20"/>'),
    chev: svg('<path d="m7 10 5 5 5-5"/>'),
    arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    mark: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="7" r="2.6" fill="currentColor"/><circle cx="18" cy="7" r="2.6" fill="currentColor" opacity=".55"/><circle cx="12" cy="17.5" r="2.6" fill="currentColor" opacity=".8"/><path d="M6 7h12M6 7l6 10.5M18 7l-6 10.5" stroke="currentColor" stroke-width="1.4" fill="none" opacity=".6"/></svg>'
  };
  const TOOLS = [
    {f: 'xray.html', n: 'X-Ray Finder', d: 'One precise search string', i: 'xray', step: 'find'},
    {f: 'stringer.html', n: 'Boolean Stringer', d: 'Every string for a role', i: 'stringer', step: 'find'},
    {f: 'talent.html', n: 'Talent Search', d: 'Search and shortlist people', i: 'talent', step: 'shortlist'},
    {f: 'desk.html', n: 'Sourcing Desk', d: 'One role, one desk', i: 'desk', step: 'work'},
    {f: 'workbench.html', n: 'Workbench', d: 'Pipeline and follow-ups', i: 'wb', step: 'work'},
    {f: 'report.html', n: 'Coverage report', d: 'Status for leadership', i: 'report', step: 'report'}
  ];
  const STEPS = [['find', 'Find', 'xray.html'], ['shortlist', 'Shortlist', 'talent.html'], ['work', 'Work', 'desk.html'], ['report', 'Report', 'report.html']];
  Hub.icons = ICONS; Hub.tools = TOOLS; Hub.steps = STEPS;

  const css = `
  .hubnav{position:sticky;top:env(safe-area-inset-top,0px);z-index:40;margin:0 calc(-1 * max(16px,env(safe-area-inset-left,0px))) 0;padding:10px max(16px,env(safe-area-inset-left,0px));display:flex;align-items:center;gap:4px;
    background:color-mix(in srgb,var(--bg,#fff) 82%,transparent);backdrop-filter:blur(14px) saturate(1.4);-webkit-backdrop-filter:blur(14px) saturate(1.4);border-bottom:1px solid var(--line,#ece8ec);font-family:var(--body,system-ui)}
  .hubnav svg{width:17px;height:17px;flex:none}
  .hubnav .hb{display:flex;align-items:center;gap:9px;font:600 15px var(--display,system-ui);letter-spacing:-.03em;color:var(--ink);text-decoration:none;margin-right:14px;white-space:nowrap}
  .hubnav .hb .mk{width:28px;height:28px;border-radius:8px;display:grid;place-items:center;background:var(--sh-solid,#1d161d);color:var(--sh-solid-ink,#fff)}
  .hubnav .hb .mk svg{width:18px;height:18px}
  .hubnav .hm{display:flex;align-items:center;gap:2px;min-width:0}
  .hubnav .hl{display:inline-flex;align-items:center;gap:7px;font:500 13.5px var(--body,system-ui);color:var(--muted);text-decoration:none;padding:7px 11px;border-radius:8px;white-space:nowrap;background:none;border:0;cursor:pointer;letter-spacing:-.005em}
  .hubnav .hl:hover{color:var(--ink);background:var(--code)}
  .hubnav .hl.on{color:var(--ink);background:var(--code);box-shadow:inset 0 0 0 1px var(--line)}
  .hubnav .hl .cv{display:inline-grid;width:14px;height:14px;transition:transform .2s}.hubnav .hl .cv svg{width:14px;height:14px}
  .hubnav .hl[aria-expanded="true"] .cv{transform:rotate(180deg)}
  .hubnav .hd{position:relative}
  .hubnav .hdp{position:absolute;top:calc(100% + 10px);left:0;width:min(560px,calc(100vw - 32px));background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:10px;box-shadow:0 24px 60px -24px rgba(0,0,0,.35);display:grid;grid-template-columns:1fr 1fr;gap:2px 8px;animation:hubIn .16s ease-out}
  @keyframes hubIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
  .hubnav .hdp .gh{grid-column:1/-1;font:500 10.5px var(--mono,monospace);letter-spacing:.08em;text-transform:uppercase;color:var(--faint,#a89ea8);padding:8px 10px 4px}
  .hubnav .ti{display:flex;gap:11px;align-items:center;padding:9px 10px;border-radius:10px;text-decoration:none;color:var(--ink)}
  .hubnav .ti:hover,.hubnav .ti.on{background:var(--code)}
  .hubnav .ti .tic{width:34px;height:34px;border-radius:9px;display:grid;place-items:center;border:1px solid var(--line);background:var(--panel);color:var(--brand-text);flex:none}
  .hubnav .ti b{display:block;font:500 13.5px var(--body);letter-spacing:-.01em}
  .hubnav .ti small{display:block;font:400 12px var(--body);color:var(--muted)}
  .hubnav .hs{margin-left:auto;display:flex;align-items:center;gap:7px;font:500 12px var(--body,system-ui);color:var(--muted);white-space:nowrap;padding:5px 10px;border:1px solid var(--line);border-radius:99px}
  .hubnav .hs i{width:7px;height:7px;border-radius:50%;background:var(--faint,#999)}
  .hubnav .hs.shared i{background:#2f9d72;box-shadow:0 0 0 3px rgba(47,157,114,.18);animation:hubPulse 2.4s ease-in-out infinite}
  @keyframes hubPulse{50%{box-shadow:0 0 0 5px rgba(47,157,114,.06)}}
  .hubnav .hs.local i{background:#d08700}
  .hubnav .ht{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:8px;border:1px solid var(--line);background:none;color:var(--muted);cursor:pointer;margin-left:6px;padding:0}
  .hubnav .ht:hover{color:var(--ink);border-color:var(--faint)}
  .hubflow{display:flex;align-items:center;gap:0;margin:14px auto 0;max-width:1180px;font:500 12px var(--body,system-ui);color:var(--muted);overflow-x:auto;scrollbar-width:none}
  .hubflow::-webkit-scrollbar{display:none}
  .hubflow .fl{font:500 10.5px var(--mono,monospace);letter-spacing:.08em;text-transform:uppercase;color:var(--faint);margin-right:12px;white-space:nowrap}
  .hubflow a.st{display:inline-flex;align-items:center;gap:7px;color:var(--muted);text-decoration:none;padding:4px 10px 4px 4px;border-radius:99px;white-space:nowrap}
  .hubflow a.st:hover{color:var(--ink)}
  .hubflow a.st i{width:20px;height:20px;border-radius:50%;display:grid;place-items:center;font:500 10.5px var(--mono,monospace);font-style:normal;border:1px solid var(--line);background:var(--panel)}
  .hubflow a.st.done i{background:var(--brand-soft);border-color:transparent;color:var(--brand-text)}
  .hubflow a.st.on{color:var(--ink);background:var(--code)}
  .hubflow a.st.on i{background:var(--sh-solid);color:var(--sh-solid-ink);border-color:transparent}
  .hubflow .ln{flex:0 0 22px;height:1px;background:var(--line);margin:0 2px}
  .hubflow .nx{margin-left:auto;display:inline-flex;align-items:center;gap:6px;color:var(--brand-text);text-decoration:none;white-space:nowrap;padding-left:14px}
  .hubflow .nx svg{width:14px;height:14px}
  .hubflow .nx:hover{text-decoration:underline}
  .hubnote{margin:10px 0 0;padding:8px 12px;border-radius:10px;font:500 12.5px var(--body,system-ui);background:var(--warnbg,#fff4e0);color:var(--warn,#a85a00)}
  @media (max-width:860px){.hubnav .hl span,.hubnav .hs span{display:none}.hubnav .hl{padding:8px}.hubnav .hs{padding:8px;border:0}.hubnav .hb{margin-right:6px}
    .hubnav .hdp{position:fixed;top:58px;left:12px;right:12px;width:auto;grid-template-columns:1fr}}
  @media (max-width:420px){.hubnav .hb>span:last-child{display:none}}
  @media (prefers-reduced-motion:reduce){.hubnav{backdrop-filter:none}.hubnav .hs.shared i,.hubnav .hdp{animation:none}}`;
/* Public mode (window.HUB_PUBLIC): the free tools stand alone. The nav lists only the public tools,
   data stays in this browser, and nothing links to the private hub. */
function mountPublic() {
  const P = window.HUB_PUBLIC;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const aura = document.createElement('div'); aura.className = 'sh-aura'; aura.setAttribute('aria-hidden', 'true'); document.body.prepend(aura);
  const safe = u => /^https:\/\//.test(u || '') ? u : './';
  const a = (k, label, ic) => k === P.self
    ? `<a class="hl on" href="./" aria-current="page">${ICONS[ic]}<span>${label}</span></a>`
    : `<a class="hl" href="${safe(P.links[k])}">${ICONS[ic]}<span>${label}</span></a>`;
  const nav = document.createElement('nav'); nav.className = 'hubnav'; nav.setAttribute('aria-label', 'Sourcing tools');
  nav.innerHTML = `<a class="hb" href="./" aria-label="Sourcing Tools home"><span class="mk">${ICONS.mark}</span><span>Sourcing Tools</span></a>`
    + `<div class="hm">${a('xray', 'X-Ray Finder', 'xray')}${a('stringer', 'Boolean Stringer', 'stringer')}</div>`
    + `<span class="hs local"><i></i><span>Free · runs in your browser</span></span><button class="ht" type="button" id="hubTheme"></button>`;
  document.body.insertBefore(nav, aura.nextSibling);
  // Grok-style call to action under the headline: jump to the tool, or read the code
  const sub = document.querySelector('.hero .sub'), start = document.querySelector('.tabs, .roles, .cols');
  if (sub && start) {
    if (!start.id) start.id = 'start';
    const c = document.createElement('div'); c.className = 'pubcta';
    c.innerHTML = `<a class="btn p" href="#${start.id}">Start searching ${ICONS.arrow}</a>`
      + (P.repo ? `<a class="btn" href="${safe(P.repo)}" target="_blank" rel="noopener noreferrer">View code</a>` : '');
  sub.after(c);
}
// Landing sections around the tool: how it works, features, a dark call to action and a footer
const L = window.HUB_LANDING;
const wrap = document.querySelector('.wrap');
if (L && wrap) {
  const e = s => String(s ?? '').replace(/[&<>"']/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[ch]);
  const PI = {
    globe: svg('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.9 5.2 3.9 8.5s-1.3 6.1-3.9 8.5c-2.6-2.4-3.9-5.2-3.9-8.5s1.3-6.1 3.9-8.5z"/>'),
    layers: svg('<path d="m12 4 8.5 4.5L12 13 3.5 8.5z"/><path d="m3.5 12.5 8.5 4.5 8.5-4.5M3.5 16.5 12 21l8.5-4.5"/>'),
    spark: svg('<path d="M12 3.5v4M12 16.5v4M3.5 12h4M16.5 12h4M6 6l2.6 2.6M15.4 15.4 18 18M6 18l2.6-2.6M15.4 8.6 18 6"/>'),
    doc: svg('<path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20z"/><path d="M14 3.5v4h4M10 12h5M10 15.5h5"/>'),
    gauge: svg('<path d="M4.5 17a8 8 0 1 1 15 0"/><path d="m12 13 4-4"/>'),
    bookmark: svg('<path d="M7 4h10a.5.5 0 0 1 .5.5V20l-5.5-3.5L6.5 20V4.5A.5.5 0 0 1 7 4z"/>'),
    copy: svg('<rect x="8" y="8" width="11.5" height="11.5" rx="2"/><path d="M15.5 8V5.5a1 1 0 0 0-1-1h-9a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1H8"/>'),
    slider: svg('<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'),
    lock: svg('<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>')
  };
// calmer hero words, from the landing config
if (L.hero) {
  const h1 = document.querySelector('.hero h1'), sb = document.querySelector('.hero .sub'), ey = document.querySelector('.top .eyebrow');
  if (h1) h1.textContent = L.hero.title;
  if (sb) sb.textContent = L.hero.sub;
  if (ey && L.hero.eyebrow) ey.innerHTML = `<i class="pub-dot"></i>${e(L.hero.eyebrow)}`;
}
// the tool becomes one app window (Raycast's product shot), with Fred in the title bar
const heroEl = document.querySelector('.hero');
if (heroEl && heroEl.nextElementSibling) {
  const app = document.createElement('section'); app.className = 'pubapp'; app.id = 'app'; app.setAttribute('aria-label', L.appName || 'The tool');
  const bar = document.createElement('div'); bar.className = 'pubapp-bar';
  bar.innerHTML = `<span class="pubapp-lights" aria-hidden="true"><i></i><i></i><i></i></span><span class="pubapp-name">${e(L.appName || '')}</span>`;
  const body = document.createElement('div'); body.className = 'pubapp-body';
  const move = []; for (let n = heroEl.nextElementSibling; n; n = n.nextElementSibling) move.push(n);
  move.forEach(x => body.appendChild(x));
  const helper = heroEl.querySelector('.helper'); if (helper) bar.appendChild(helper);
  app.append(bar, body);
  const stage = document.createElement('div'); stage.className = 'pubstage'; stage.append(app);
  heroEl.after(stage);
  document.querySelectorAll('.pubcta .btn.p').forEach(a => a.setAttribute('href', '#app'));
}
// the operators cheat sheet starts tucked away behind a quiet toggle
const opRow = document.getElementById('opRow'), opPanel = opRow && opRow.closest('.panel');
if (opPanel) {
  if (!opPanel.id) opPanel.id = 'opPanel';
  const tg = document.createElement('button'); tg.type = 'button'; tg.className = 'pub-optoggle'; tg.setAttribute('aria-controls', opPanel.id);
  const lab = document.createElement('span'); tg.append(lab); tg.insertAdjacentHTML('beforeend', ICONS.chev);
  const set = open => {
    opPanel.hidden = !open; tg.setAttribute('aria-expanded', String(open)); tg.classList.toggle('on', open);
    lab.textContent = open ? 'Hide Boolean operators' : 'Show Boolean operators';
    try { localStorage.setItem('pub-ops', open ? '1' : '0'); } catch (err) {}
  };
  let start0 = false; try { start0 = localStorage.getItem('pub-ops') === '1'; } catch (err) {}
  opPanel.before(tg); set(start0);
  tg.onclick = () => set(opPanel.hidden);
}
const sec = document.createElement('div'); sec.className = 'publand';
  sec.innerHTML =
    `<section class="pl-sec" id="how" aria-labelledby="howH"><p class="pl-eyebrow">How it works</p><h2 id="howH">${e(L.howTitle)}</h2>${L.howSub ? `<p class="pl-sub">${e(L.howSub)}</p>` : ''}`
    + `<ol class="pl-steps">${L.steps.map(([t, d], i) => `<li class="pl-step"><span class="pl-n">${i + 1}</span><h3>${e(t)}</h3><p>${e(d)}</p></li>`).join('')}</ol></section>`
    + `<section class="pl-sec" id="features" aria-labelledby="featH"><p class="pl-eyebrow">Features</p><h2 id="featH">${e(L.featTitle)}</h2>${L.featSub ? `<p class="pl-sub">${e(L.featSub)}</p>` : ''}`
    + `<ul class="pl-feats">${L.features.map(([ic, t, d]) => `<li class="pl-feat"><span class="pl-ic">${PI[ic] || PI.spark}</span><h3>${e(t)}</h3><p>${e(d)}</p></li>`).join('')}</ul></section>`
    + `<section class="pl-cta" aria-labelledby="ctaH"><div><h2 id="ctaH">${e(L.ctaTitle)}</h2><p>${e(L.ctaText)}</p></div>`
    + `<div class="pl-cta-btns"><a class="btn pl-light" href="#app">Start searching ${ICONS.arrow}</a>`
    + (L.other ? `<a class="btn pl-ghost" href="${safe(L.other.url)}">Try ${e(L.other.name)}</a>` : '') + `</div></section>`
    + `<footer class="pl-foot"><span><b>Sourcing Tools</b> · Free, no sign-in, nothing leaves your browser.</span>`
    + `<span>${P.repo ? `<a href="${safe(P.repo)}" target="_blank" rel="noopener noreferrer">Code on GitHub</a> · ` : ''}`
    + (L.byUrl ? `<a href="${safe(L.byUrl)}" target="_blank" rel="noopener noreferrer">Made by ${e(L.by)}</a>` : '') + `</span></footer>`;
  wrap.appendChild(sec);
  const hm = nav.querySelector('.hm');
  if (hm) hm.insertAdjacentHTML('beforeend', `<a class="hl pl-anchor" href="#how"><span>How it works</span></a><a class="hl pl-anchor" href="#features"><span>Features</span></a>`);
}
// Raycast-style command palette: ⌘K (or /) to jump to any network, role or action without the mouse
document.documentElement.dataset.tool = P.self;
{
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const mod = isMac ? '⌘' : 'Ctrl';
  const kb = document.createElement('button'); kb.type = 'button'; kb.className = 'pk-open'; kb.setAttribute('aria-label', 'Search commands');
  kb.innerHTML = `${ICONS.xray}<span>Search</span><kbd>${mod}</kbd><kbd>K</kbd>`;
  const st = nav.querySelector('.hs'); nav.insertBefore(kb, st || null);
  const hint = document.querySelector('.pubcta');
  if (hint) hint.insertAdjacentHTML('beforeend', `<span class="pk-hint">or press <kbd>${mod}</kbd><kbd>K</kbd></span>`);
  const ov = document.createElement('div'); ov.className = 'pk'; ov.hidden = true;
  ov.innerHTML = `<div class="pk-box" role="dialog" aria-modal="true" aria-label="Command palette"><div class="pk-in">${ICONS.xray}<input type="text" placeholder="Search networks, roles and actions…" aria-label="Search commands" autocomplete="off" spellcheck="false"><kbd>esc</kbd></div><div class="pk-list" role="listbox"></div><div class="pk-foot"><span><kbd>↑</kbd><kbd>↓</kbd> to move</span><span><kbd>↵</kbd> to run</span><span><kbd>esc</kbd> to close</span></div></div>`;
  document.body.appendChild(ov);
  const inp = ov.querySelector('input'), list = ov.querySelector('.pk-list');
  const txt = el => (el.textContent || '').replace(/\s+/g, ' ').trim();
  const shown = el => el && !el.hidden && el.offsetParent !== null;
  const jump = el => { el.scrollIntoView({block: 'center', behavior: 'smooth'}); };
  function commands() {
    const c = [];
    document.querySelectorAll('.tabs [role=tab]').forEach(t => c.push({g: 'Networks', l: 'Search ' + txt(t), run: () => { t.click(); jump(t); }}));
    document.querySelectorAll('#roles [data-role]').forEach(r => c.push({g: 'Roles', l: txt(r), run: () => { r.click(); jump(r); }}));
    document.querySelectorAll('#breadth button').forEach(b => c.push({g: 'How wide', l: 'Make it ' + txt(b).toLowerCase(), run: () => { b.click(); jump(b); }}));
    [['goG', 'Open the search in Google'], ['goN', null], ['copy', 'Copy the search string'], ['save', 'Save this search'], ['copyAll', 'Copy the whole pack'], ['mR', 'Write a raw string'], ['mB', 'Use the builder']]
      .forEach(([id, l]) => { const el = document.getElementById(id); if (shown(el)) c.push({g: 'Actions', l: l || txt(el), run: () => el.click()}); });
    const ot = document.querySelector('.pub-optoggle'); if (ot) c.push({g: 'Actions', l: (ot.getAttribute('aria-expanded') === 'true' ? 'Hide' : 'Show') + ' Boolean operators', run: () => { ot.click(); jump(ot); }});
    c.push({g: 'Go to', l: 'How it works', run: () => location.hash = '#how'}, {g: 'Go to', l: 'Features', run: () => location.hash = '#features'});
    Object.entries(P.links || {}).forEach(([k, u]) => { if (k !== P.self) c.push({g: 'Go to', l: 'Open ' + (k === 'xray' ? 'X-Ray Finder' : 'Boolean Stringer'), run: () => { location.href = safe(u); }}); });
    if (P.repo) c.push({g: 'Go to', l: 'View the code on GitHub', run: () => window.open(safe(P.repo), '_blank', 'noopener')});
    c.push({g: 'Settings', l: theme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme', run: () => setTheme(theme() === 'dark' ? 'light' : 'dark')});
    return c;
  }
  let items = [], sel = 0, last = null;
  function draw() {
    const q = inp.value.trim().toLowerCase();
    items = commands().filter(x => !q || (x.g + ' ' + x.l).toLowerCase().includes(q));
    sel = Math.min(sel, Math.max(0, items.length - 1));
    list.replaceChildren();
    if (!items.length) { const p = document.createElement('p'); p.className = 'pk-empty'; p.textContent = 'No matches. Try a network or a role.'; list.append(p); return; }
    let g = '';
    items.forEach((x, i) => {
      if (x.g !== g) { g = x.g; const h = document.createElement('div'); h.className = 'pk-g'; h.textContent = g; list.append(h); }
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pk-it' + (i === sel ? ' on' : ''); b.setAttribute('role', 'option'); b.setAttribute('aria-selected', String(i === sel));
      const s = document.createElement('span'); s.textContent = x.l; b.append(s);
      if (i === sel) { const k = document.createElement('kbd'); k.textContent = '↵'; b.append(k); }
      b.onmouseenter = () => { if (sel !== i) { sel = i; draw(); } };
      b.onclick = () => runIt(i);
      list.append(b);
    });
    const on = list.querySelector('.pk-it.on'); if (on) on.scrollIntoView({block: 'nearest'});
  }
  function open() { last = document.activeElement; ov.hidden = false; document.documentElement.classList.add('pk-lock'); inp.value = ''; sel = 0; draw(); setTimeout(() => inp.focus(), 0); }
  function close() { ov.hidden = true; document.documentElement.classList.remove('pk-lock'); if (last && last.focus) last.focus(); }
  function runIt(i) { const x = items[i]; if (!x) return; close(); setTimeout(() => x.run(), 30); }
  kb.onclick = open;
  ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
  inp.addEventListener('input', () => { sel = 0; draw(); });
  inp.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); draw(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); draw(); }
    else if (e.key === 'Enter') { e.preventDefault(); runIt(sel); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Tab') { e.preventDefault(); }
  });
  document.addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '') || (e.target && e.target.isContentEditable);
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); ov.hidden ? open() : close(); }
    else if (e.key === '/' && !typing && ov.hidden) { e.preventDefault(); open(); }
  });
}
paintThemeBtn();
  document.getElementById('hubTheme').onclick = () => setTheme(theme() === 'dark' ? 'light' : 'dark');
}
function mountNav() {
  if (window.HUB_PUBLIC) { if (!document.querySelector('.hubnav')) mountPublic(); return; }
    if (document.querySelector('.hubnav')) return;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const aura = document.createElement('div'); aura.className = 'sh-aura'; aura.setAttribute('aria-hidden', 'true'); document.body.prepend(aura);
    const link = (f, label, ic) => `<a class="hl${f === here ? ' on' : ''}" href="${f}"${f === here ? ' aria-current="page"' : ''}>${ICONS[ic]}<span>${label}</span></a>`;
    const cur = TOOLS.find(t => t.f === here && t.f !== 'report.html');
    const toolLink = t => `<a class="ti${t.f === here ? ' on' : ''}" href="${t.f}"${t.f === here ? ' aria-current="page"' : ''}><span class="tic">${ICONS[t.i]}</span><span><b>${t.n}</b><small>${t.d}</small></span></a>`;
    const nav = document.createElement('nav'); nav.className = 'hubnav'; nav.setAttribute('aria-label', 'Sourcing Hub');
    nav.innerHTML = `<a class="hb" href="index.html" aria-label="Sourcing Hub home"><span class="mk">${ICONS.mark}</span><span>Sourcing Hub</span></a>`
      + `<div class="hm">${link('index.html', 'Home', 'home')}${link('dashboard.html', 'Dashboard', 'dash')}${link('roles.html', 'Open roles', 'roles')}`
      + `<div class="hd"><button class="hl${cur ? ' on' : ''}" type="button" id="hubToolsBtn" aria-expanded="false" aria-controls="hubTools">${ICONS.tools}<span>${cur ? cur.n : 'Tools'}</span><span class="cv">${ICONS.chev}</span></button>`
      + `<div class="hdp" id="hubTools" hidden><div class="gh">Find people</div>${TOOLS.filter(t => t.step === 'find' || t.step === 'shortlist').map(toolLink).join('')}<div class="gh">Work the pipeline</div>${TOOLS.filter(t => t.step === 'work').map(toolLink).join('')}</div></div>`
      + `${link('report.html', 'Report', 'report')}</div>`
      + `<span class="hs" id="hubStatus"><i></i><span>Connecting…</span></span><button class="ht" type="button" id="hubTheme"></button>`;
    document.body.insertBefore(nav, aura.nextSibling);
    let after = nav;
    const tool = TOOLS.find(t => t.f === here);
    if (tool) {
      const si = STEPS.findIndex(s => s[0] === tool.step), nextTool = TOOLS[TOOLS.indexOf(tool) + 1];
      const flow = document.createElement('div'); flow.className = 'hubflow'; flow.setAttribute('aria-label', 'Where this tool sits in the sourcing flow');
      flow.innerHTML = `<span class="fl">Flow</span>` + STEPS.map(([k, l, f], i) => `${i ? '<span class="ln"></span>' : ''}<a class="st${i === si ? ' on' : i < si ? ' done' : ''}" href="${f}"${i === si ? ' aria-current="step"' : ''}><i>${i + 1}</i>${l}</a>`).join('')
        + (nextTool ? `<a class="nx" href="${nextTool.f}">Next: ${nextTool.n} ${ICONS.arrow}</a>` : `<a class="nx" href="dashboard.html">Back to dashboard ${ICONS.arrow}</a>`);
      nav.after(flow); after = flow;
    }
    const note = document.createElement('div'); note.className = 'hubnote'; note.id = 'hubNote'; note.hidden = true;
    after.after(note);
    const btn = document.getElementById('hubToolsBtn'), pop = document.getElementById('hubTools');
    const open = v => { pop.hidden = !v; btn.setAttribute('aria-expanded', String(v)); };
    btn.onclick = e => { e.stopPropagation(); open(pop.hidden); };
    document.addEventListener('click', e => { if (!pop.hidden && !pop.contains(e.target)) open(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) { open(false); btn.focus(); } });
    renderStatus(); paintThemeBtn();
    document.getElementById('hubTheme').onclick = () => setTheme(theme() === 'dark' ? 'light' : 'dark');
  }
  /* ---------- Fred's animations: smooth hand-off between still poses and animated clips ----------
     The clips are framed differently from the poses, so a plain swap made Fred jump, grow and slide.
     Each clip now takes the pose's exact size and feet position, is shifted so his body stays centred,
     is decoded before it shows, and cross-fades in and out (CSS in skin.css). */
  const CLIP_CX = {wave: .43, arms: .59, magnify: .52, upside: .53};   // body centre in each clip's first frame
  const CLIP_SWAP = {joy: 'arms'};                                     // joy shrinks Fred to two-thirds; use ta-da instead
  const clipCache = {};
  const clipSrc = n => 'fred/clip-' + n + '.webp';
  Hub.preloadClips = names => (names || []).forEach(n => { n = CLIP_SWAP[n] || n; if (clipCache[n]) return; const i = new Image(); i.src = clipSrc(n); clipCache[n] = i; if (i.decode) i.decode().catch(() => {}); });
  Hub.fredStop = (host, el) => {
    if (!host || !el) return;
    clearTimeout(el._t); clearTimeout(el._h);
    host.classList.add('xf'); clearTimeout(host._xf); host._xf = setTimeout(() => host.classList.remove('xf'), 300); host.classList.remove('playing'); el.classList.remove('show');
    el._h = setTimeout(() => { if (!el.classList.contains('show')) el.hidden = true; }, 240);
  };
  Hub.fredClip = (host, el, name, ms) => {
    if (!host || !el) return;
    const n = CLIP_SWAP[name] || name, src = clipSrc(n);
    clearTimeout(el._t); clearTimeout(el._h);
    const pose = host.querySelector('img.pose.on') || host.querySelector('img.pose');
    if (pose) { const cs = getComputedStyle(pose); el.style.height = cs.height; el.style.bottom = cs.bottom; }
    el.dataset.n = n; el.classList.remove('show'); el.hidden = false;
    el.removeAttribute('src'); el.src = src;                              // restart the animation from frame one
    const show = () => {
      if (el.dataset.n !== n) return;
      const w = el.getBoundingClientRect().width || 0;
      el.style.transform = `translateX(calc(-50% + ${((.5 - (CLIP_CX[n] ?? .5)) * w).toFixed(1)}px))`;
      host.classList.add('xf'); clearTimeout(host._xf); host._xf = setTimeout(() => host.classList.remove('xf'), 300); el.classList.add('show'); host.classList.add('playing');
    };
    const loaded = () => new Promise((res, rej) => { if (el.complete && el.naturalWidth) return res(); el.addEventListener('load', res, {once: true}); el.addEventListener('error', rej, {once: true}); });
    (el.decode ? el.decode().catch(loaded) : loaded()).then(show, () => Hub.fredStop(host, el));
    el._t = setTimeout(() => Hub.fredStop(host, el), (ms || 5000) + 80);
  };

  /* ---------- one theme for the whole suite: dark unless someone picks light ---------- */
  const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  const MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>';
  function theme() { return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'; }
  function paintThemeBtn() {
    const b = document.getElementById('hubTheme'); if (!b) return;
    const dark = theme() === 'dark';
    b.innerHTML = dark ? SUN : MOON;
    b.title = dark ? 'Switch to light' : 'Switch to dark';
    b.setAttribute('aria-label', b.title);
  }
  function setTheme(t) {
    const root = document.documentElement;
    root.classList.add('theming');
    root.dataset.theme = t === 'light' ? 'light' : 'dark';
    try { localStorage.setItem('sh-theme', root.dataset.theme); } catch (e) {}
    paintThemeBtn();
    dispatchEvent(new Event('hubtheme'));
    setTimeout(() => root.classList.remove('theming'), 350);
  }
  addEventListener('storage', e => { if (e.key === 'sh-theme' && e.newValue) { document.documentElement.dataset.theme = e.newValue === 'dark' ? 'dark' : 'light'; paintThemeBtn(); dispatchEvent(new Event('hubtheme')); } });
  if (!document.documentElement.dataset.theme) document.documentElement.dataset.theme = (() => { try { return localStorage.getItem('sh-theme') === 'dark' ? 'dark' : 'light'; } catch (e) { return 'light'; } })();
  Hub.setTheme = setTheme; Hub.theme = theme;

  function renderStatus() {
    const s = document.getElementById('hubStatus'); if (!s) return;
    const t = {shared: 'Live · shared with team', local: 'Saved in this browser only', loading: 'Connecting…', readonly: 'Read-only'}[state.mode] || '';
    s.className = 'hs ' + state.mode; s.querySelector('span').textContent = state.canWrite === false && state.mode === 'shared' ? 'Shared · view only' : t;
    const n = document.getElementById('hubNote'); if (n) { n.textContent = state.note; n.hidden = !state.note; }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountNav); else mountNav();

  window.Hub = Hub;
})();
