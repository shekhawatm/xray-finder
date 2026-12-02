# X-Ray Finder

**Live:** https://xray-finder.vercel.app

Find people on 16 networks with one precise Google X-ray search. Pick a network, type a job title, press **Open in Google**. Nothing is scraped and nothing leaves your browser.

Sister tool: [Boolean Search Stringer](https://boolean-search-stringer.vercel.app), which builds every string for a role at once.

## What it does

- **16 networks:** LinkedIn, X, GitHub, Stack Overflow, Dribbble, Behance, Wellfound, Toptal, Reddit, YouTube, Quora, Medium and more. Each one gets the right `site:` and `inurl:` filters.
- **Builder or raw string:** fill in the title, skills, exclusions, location, company and education boxes, and the string builds itself. Or write your own.
- **Boolean operators, explained:** tap `AND`, `OR`, `NOT`, `" "`, `( )`, `site:`, `intitle:` and the others to insert them and see what each one does.
- **Quick starts:** one-click examples for common roles, such as product designer, security engineer and ML engineer.
- **Paste a job description:** it pulls out the title for you.
- **Word counter:** shows how many of Google's 32 words your string uses.
- **Saved searches:** keep the ones you reuse. They are stored in this browser only.
- **⌘K command palette:** press ⌘K (Ctrl+K on Windows) or `/` to jump to any network, quick-start role or action, such as Open in Google, Copy or Save, without touching the mouse. Use ↑ ↓ to move, ↵ to run and esc to close.
- **Dark and light themes:** dark by default, light one click away. Fred, a small helper, gives tips as you go.

## How it works

It's a single static page: plain HTML, CSS and JavaScript, with no build step, no backend, no sign-in and no tracking. The search opens on Google, or on the network's own search where it has one. Saved searches use your browser's local storage.

## Run it locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

## Files

| File | What it is |
|---|---|
| `index.html` | The tool |
| `hub.js` | Small shared layer: top navigation, theme switch and browser storage |
| `skin.css` | The shared look |
| `fred/` | Fred's poses and animations (WebP) |
| `vercel.json` | Hosting settings |

## Deploy

Pushing to `main` deploys to Vercel automatically.
