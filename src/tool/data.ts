// Static definitions for X-Ray Finder: networks, quick-start roles, title synonyms, the skills and
// countries the job-description reader looks for, Boolean operators, and Fred's poses and clips.
// Copied from the single-page version; the strings are part of the product, keep them verbatim.

export interface Network {
  label: string;
  /** The site: filter that starts every string for this network. */
  site: string;
  /** LinkedIn only: shows the employer and education fields. */
  li?: boolean;
  /** Words always excluded on this network. */
  auto?: string[];
  /** The network's own people search, when it has one. */
  native?: (q: string) => string;
  nativeLabel?: string;
  /** What Fred says when the tab is picked. */
  say: string;
  steps: string[];
}

export const IN = ['India', 'Bangalore', 'Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Pune', 'Chennai', 'Gurgaon', 'Noida'];

const enc = encodeURIComponent;

export const NET = {
  linkedin: {label: 'LinkedIn', site: 'site:linkedin.com/in', li: true, native: (q: string) => 'https://www.linkedin.com/search/results/people/?keywords=' + enc(q), nativeLabel: 'Open in LinkedIn', say: 'LinkedIn. Headset on, let’s find people.', steps: ['Fill in a job title and one or two keywords. Fewer keywords give more results.', 'Press Open in Google.', 'Open profiles in a private window to see the full page.', 'In small markets, drop keywords until results appear.']},
  x: {label: 'X', site: '(site:x.com OR site:twitter.com) -inurl:status', auto: ['job', 'jobs', 'recruiter', 'HR', 'careers'], native: (q: string) => 'https://x.com/search?q=' + enc(q) + '&f=user', nativeLabel: 'Open in X', say: 'On X now. Searching bios.', steps: ['Use words people put in their bio: the role, the craft, the tools.', 'Open in Google finds profiles. Open in X searches the People tab with your own login.', 'Words like job, recruiter and careers are excluded for you in Google.']},
  github: {label: 'GitHub', site: 'site:github.com', native: (q: string) => 'https://github.com/search?type=users&q=' + enc(q), nativeLabel: 'Open on GitHub', say: 'GitHub. Let’s read some code.', steps: ['Put languages and tools in keywords, for example Go, Node.', 'Add a city or country for a local search.', 'Open a profile, check pinned repos and recent commits.']},
  stackoverflow: {label: 'Stack Overflow', site: 'site:stackoverflow.com/users', say: 'Stack Overflow. Great answers mean great engineers.', steps: ['Put the technologies in keywords.', 'Use a city for big markets and a country for small ones.', 'Profiles with a website or reputation are easier to reach and more active.']},
  dribbble: {label: 'Dribbble', site: 'site:dribbble.com -inurl:shots', say: 'Dribbble. Time to look at great work.', steps: ['Put the craft in keywords: brand identity, product design, motion.', 'Open the profile, check recent shots and the contact link.', 'Exclude a word like animation to keep only static work.']},
  behance: {label: 'Behance', site: 'site:behance.net -inurl:gallery', say: 'Behance. Case studies first, always.', steps: ['Search by craft and tools. Gallery pages are filtered out so you land on profiles.', 'Open a profile, read the newest case studies first.', 'Confirm the person on LinkedIn before reaching out.']},
  wellfound: {label: 'Wellfound', site: 'site:wellfound.com/u', say: 'Wellfound. Startup people.', steps: ['Good for startup people. Use the role title and a product keyword.', 'Open the profile and check the roles and the stage of each company.']},
  toptal: {label: 'Toptal', site: 'site:toptal.com -inurl:blog -inurl:resources', say: 'Toptal. Vetted freelancers.', steps: ['Public profiles of vetted freelancers. Use a skill or job title.', 'Add a country to filter by location.', 'Exclude junior and intern to keep the pool senior.']},
  reddit: {label: 'Reddit', site: 'site:reddit.com/user', native: (q: string) => 'https://www.reddit.com/search/?type=people&q=' + enc(q), nativeLabel: 'Open on Reddit', say: 'Reddit. Read the bio for links.', steps: ['Best for hobbyist and craft communities. Put the skill in keywords.', 'Also try posts: use Raw string with site:reddit.com/r/forhire or the role’s own subreddit.', 'Reddit profiles are anonymous. Look for a portfolio or LinkedIn link in the bio.']},
  youtube: {label: 'YouTube', site: 'site:youtube.com/@', native: (q: string) => 'https://www.youtube.com/results?sp=EgIQAg%253D%253D&search_query=' + enc(q), nativeLabel: 'Open on YouTube', say: 'YouTube. Check the About tab.', steps: ['Finds creators, teachers and speakers. Put the topic in keywords.', 'Open the About tab for a business email or website.', 'Good for developer advocates, designers who teach and video editors.']},
  quora: {label: 'Quora', site: 'site:quora.com/profile', native: (q: string) => 'https://www.quora.com/search?type=profile&q=' + enc(q), nativeLabel: 'Open on Quora', say: 'Quora. Read a few answers.', steps: ['Finds people who answer questions in your field. Put the topic in keywords.', 'Read a few answers. They show how the person thinks and writes.', 'Good for writers, analysts, marketers and domain experts.']},
  medium: {label: 'Medium', site: 'site:medium.com/@', native: (q: string) => 'https://medium.com/search/users?q=' + enc(q), nativeLabel: 'Open on Medium', say: 'Medium. Read the latest two posts.', steps: ['Finds writers. Put the topic or skill in keywords.', 'Open the profile and read the latest two posts.', 'Good for content, product, engineering and design thinkers.']},
  producthunt: {label: 'Product Hunt', site: 'site:producthunt.com/@', native: (q: string) => 'https://www.producthunt.com/search?q=' + enc(q), nativeLabel: 'Open on Product Hunt', say: 'Product Hunt. See what they launched.', steps: ['Finds makers and early adopters. Put the product type in keywords.', 'Check what they launched and the comments on it.', 'Good for founders, growth marketers and product people.']},
  contra: {label: 'Contra', site: 'site:contra.com -inurl:blog -inurl:opportunity', say: 'Contra. Independents with portfolios.', steps: ['Independent professionals with public portfolios. Put the craft in keywords.', 'Open the profile for rates, past clients and availability.', 'Good for designers, marketers, developers and editors.']},
  figma: {label: 'Figma', site: 'site:figma.com/@', native: (q: string) => 'https://www.figma.com/community/search?resource_type=profiles&q=' + enc(q), nativeLabel: 'Open on Figma', say: 'Figma. Open the files they published.', steps: ['Finds designers who publish files and plugins in Figma Community.', 'Open the profile and check the files and likes.', 'Good for product designers, UI designers and design system people.']},
  instagram: {label: 'Instagram', site: 'site:instagram.com -inurl:/p/ -inurl:/reel/ -inurl:/explore/', say: 'Instagram is weak for hiring. Visual creators only.', steps: ['Weak for hiring. Google indexes few profiles, mostly bios.', 'Use it for visual creators, photographers and motion artists only.', 'Check the bio for a portfolio link, then continue there.']},
} satisfies Record<string, Network>;

export type NetKey = keyof typeof NET;
export const NET_KEYS = Object.keys(NET) as NetKey[];
export const isNetKey = (k: unknown): k is NetKey => typeof k === 'string' && Object.prototype.hasOwnProperty.call(NET, k);

export interface RolePreset { title: string; inc: string; exc: string }
export const ROLES: Record<string, RolePreset> = {
  'Performance marketer': {title: 'Performance Marketer, Paid Media Manager, Growth Marketer, Media Buyer', inc: 'Meta Ads, Google Ads', exc: 'intern, student, junior'},
  'Product designer': {title: 'Product Designer, Mobile Product Designer, UX Designer, Interaction Designer', inc: 'Figma, design systems', exc: 'graphic designer, intern, student'},
  'Brand & web designer': {title: 'Brand Designer, Web Designer, Visual Designer, Art Director', inc: 'Framer | Webflow, brand identity', exc: 'intern, student'},
  'Security engineer': {title: 'Security Engineer, Application Security Engineer, Cloud Security Engineer, Product Security Engineer', inc: 'AWS, threat modeling', exc: 'intern, student, helpdesk'},
  'Full stack (Go, Node)': {title: 'Full Stack Engineer, Software Engineer, Backend Engineer', inc: 'Go | Golang, Node', exc: 'intern, student, junior'},
  'ML engineer': {title: 'Machine Learning Engineer, ML Engineer, AI Engineer, Applied Scientist', inc: 'PyTorch, LLM', exc: 'intern, student'},
  'Technical recruiter': {title: 'Technical Recruiter, Sourcer, Talent Acquisition Partner', inc: 'engineering hiring', exc: 'intern, agency'},
};

/** Title synonyms suggested under the Job title box, keyed by a pattern on the first title. */
export const SYN: [RegExp, string[]][] = [
  [/design/i, ['Product Designer', 'UX Designer', 'UI Designer', 'Visual Designer', 'Brand Designer', 'Interaction Designer']],
  [/market|growth|paid/i, ['Performance Marketer', 'Growth Marketer', 'Paid Media Manager', 'Media Buyer', 'Demand Generation Manager']],
  [/secur/i, ['Security Engineer', 'AppSec Engineer', 'Cloud Security Engineer', 'DevSecOps Engineer', 'Detection Engineer']],
  [/machine|\bml\b|\bai\b|data scien/i, ['Machine Learning Engineer', 'ML Engineer', 'AI Engineer', 'Applied Scientist', 'Data Scientist']],
  [/engineer|develop|software|full ?stack|backend|frontend/i, ['Software Engineer', 'Full Stack Engineer', 'Backend Engineer', 'Software Developer', 'Staff Engineer']],
  [/recruit|talent|sourc/i, ['Technical Recruiter', 'Talent Acquisition Partner', 'Sourcer', 'Recruiting Manager']],
  [/people|\bhr\b|human/i, ['People Operations Manager', 'HR Manager', 'People Partner', 'HR Business Partner']],
  [/sales|account exec|\bae\b|sdr|bdr/i, ['Account Executive', 'Enterprise Account Executive', 'Sales Development Representative', 'Business Development Representative']],
  [/product manag|\bpm\b/i, ['Product Manager', 'Senior Product Manager', 'Technical Product Manager', 'Product Owner']],
];

export const SKILLS = ['Go', 'Golang', 'Node', 'Node.js', 'TypeScript', 'JavaScript', 'React', 'Python', 'Rust', 'Java', 'Kotlin', 'Swift', 'SwiftUI', 'Ruby', 'Kubernetes', 'AWS', 'GCP', 'Azure', 'Terraform', 'Docker', 'PostgreSQL', 'GraphQL', 'Kafka', 'Figma', 'Framer', 'Webflow', 'Meta Ads', 'Google Ads', 'SEO', 'SQL', 'design systems', 'threat modeling', 'SOC 2', 'AppSec', 'prototyping', 'brand identity', 'motion', 'CAC', 'ROAS', 'LLM', 'PyTorch', 'machine learning', 'Salesforce', 'HubSpot', 'SaaS'];

export const COUNTRIES = ['Argentina', 'Australia', 'Brazil', 'Canada', 'Chile', 'Colombia', 'Egypt', 'France', 'Germany', 'Ghana', 'Ireland', 'Israel', 'Italy', 'Kenya', 'Mexico', 'Netherlands', 'Nigeria', 'Pakistan', 'Philippines', 'Poland', 'Portugal', 'Romania', 'South Africa', 'Spain', 'Sweden', 'Switzerland', 'Turkey', 'Ukraine', 'United Kingdom', 'United States', 'Uruguay', 'Vietnam'];

export const EDU = {d: ['Bachelor', 'BSc', 'BA', 'Degree'], m: ['Masters', 'MSc', 'MBA', 'MA'], p: ['PhD', 'Doctorate', 'Doctoral']};
export type EduKey = keyof typeof EDU;
export const isEduKey = (k: unknown): k is EduKey => k === 'd' || k === 'm' || k === 'p';

export interface Operator {
  /** Chip label. */
  t: string;
  /** Pose Fred takes (unused by the page, kept from the original data). */
  p?: string;
  /** What it does. */
  d: string;
  ex: string;
  /** How the builder handles it. */
  b: string;
  /** Text inserted in Raw mode. */
  ins: string;
  /** Text inserted in the builder (title or keywords box). */
  bi?: string;
  /** Builder: focus Keywords to exclude instead of inserting. */
  exc?: boolean;
  /** -1: put the caret inside the inserted pair. */
  cur?: number;
}

export const OPS: Operator[] = [
  {t: 'AND', p: 'notes', d: 'Both sides must appear.', ex: '"product designer" AND Figma', b: 'Builder: a comma between keywords does this.', ins: ' AND ', bi: ', '},
  {t: 'OR', d: 'Either side can appear. Widens the search.', ex: '(Go OR Golang) AND Node', b: 'Builder: use | inside one keyword, like Go | Golang.', ins: ' OR ', bi: ' | '},
  {t: 'NOT / -', d: 'Leaves out a word. Google writes it as a minus, with no space after it.', ex: '"security engineer" -intern -student', b: 'Builder: type it in Keywords to exclude. Moved you there.', ins: ' -', exc: true},
  {t: '" "', d: 'Exact phrase. The words must appear together, in that order.', ex: '"head of growth"', b: 'Builder: multi-word terms are quoted for you.', ins: '""', cur: -1},
  {t: '( )', d: 'Groups terms so OR and AND apply to the right things.', ex: '("brand designer" OR "art director") AND Webflow', b: 'Builder: groups are added for you when you use | or several titles.', ins: '()', cur: -1},
  {t: '|', d: 'Same as OR. Quicker to type.', ex: 'Go | Golang', b: 'Builder: this is the quickest way to say OR.', ins: ' | ', bi: ' | '},
  {t: '*', d: 'Wildcard for one or more words, inside a quoted phrase.', ex: '"head of * marketing"', b: 'Works in Google inside a quoted phrase. Use Raw.', ins: '*'},
  {t: 'site:', d: 'Only search one website or one part of it.', ex: 'site:linkedin.com/in', b: 'Builder: the network tab sets this for you.', ins: 'site:'},
  {t: 'intitle:', d: 'The word must be in the page title. Great for profile headlines.', ex: 'intitle:designer', b: 'One word only in the builder. Use Raw for phrases.', ins: 'intitle:', bi: 'intitle:'},
  {t: 'inurl:', d: 'The word must be in the web address.', ex: 'inurl:portfolio', b: 'One word only in the builder.', ins: 'inurl:', bi: 'inurl:'},
  {t: 'filetype:', d: 'Finds files, such as public CVs.', ex: 'filetype:pdf "product designer" (resume OR cv)', b: 'Use Raw. It is a file search, not profiles.', ins: 'filetype:'},
  {t: 'AROUND()', d: 'Two words near each other, within N words.', ex: '"designer" AROUND(4) "mobile"', b: 'Use Raw. Handy when exact phrases miss people.', ins: ' AROUND(4) '},
];

/* ---------- Fred ---------- */
export const POSES = ['hips', 'bounce', 'email', 'notes', 'tasks', 'laptop', 'brief', 'talk', 'call', 'cal', 'capture', 'callb', 'rec', 'phone'] as const;
export type Pose = (typeof POSES)[number];

/** Each animated clip and how long it plays, in ms. */
export const CLIPS = {arms: 5000, calendar: 4000, heart: 5000, joy: 5000, juggle: 4000, magnify: 5000, notes: 5000, typing: 5000, upside: 5000, wave: 5000};
export type Clip = keyof typeof CLIPS;

/** Fred changes outfit for every network. */
export const OUTFIT: Record<NetKey, Pose> = {linkedin: 'callb', x: 'phone', github: 'capture', stackoverflow: 'laptop', dribbble: 'rec', behance: 'brief', wellfound: 'cal', toptal: 'talk', reddit: 'talk', youtube: 'rec', quora: 'call', medium: 'brief', producthunt: 'bounce', contra: 'email', figma: 'tasks', instagram: 'phone'};
export const TABCLIP: Record<NetKey, Clip> = {linkedin: 'wave', x: 'magnify', github: 'typing', stackoverflow: 'notes', dribbble: 'joy', behance: 'heart', wellfound: 'calendar', toptal: 'juggle', reddit: 'arms', youtube: 'upside', quora: 'heart', medium: 'typing', producthunt: 'joy', contra: 'calendar', figma: 'magnify', instagram: 'wave'};
export const IDLE: Clip[] = ['wave', 'heart', 'upside', 'typing', 'arms', 'juggle'];
export const TIPS = ['Tip: quote multi-word skills.', 'Only uppercase OR and AND work.', 'Use exclusions to cut noise, not people.', 'Fewer keywords, more results.', 'Try Raw string for intitle: phrases.'];
