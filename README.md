# Youth in Equity website

The site for youthinequity.ca. It runs as a Cloudflare Worker, and every push to `main` redeploys it automatically.

## Editing the site (no code)
1. Go to **https://app.pagescms.org** and sign in with GitHub.
2. Open **matedjabatey/youthinequity-site**.
3. Pick a section from the sidebar (Top banner, Programs, Events, Team, …), edit it, and click **Save**.
4. The live site updates about a minute later.

**Mauve articles:** open *Home · 3. Mauve (articles)*, add an article (title, date, summary, body), and drag it to the
top of the list to feature it on the home page. Each article gets its own page at `/mauve/<web-address>`,
and `/mauve` lists them all.

Each section has a **Show this section** switch to hide it without deleting anything.
Photos and logos you upload are stored in `public/assets/uploads/`.

## How it's built
```
content/*.json        The text for each section (this is what the editor changes)
.pages.yml            Defines the editor's fields for each section
src/render.js         HTML templates that turn content into pages
src/mauve.js          Mauve article pages + safe HTML filter for article text
src/worker.js         Serves pages; redirects www → youthinequity.ca
public/               CSS, JS, logo, favicon, uploads, robots.txt
wrangler.jsonc        Cloudflare Worker config
```

Local preview: `npm install && npm run dev`, then open http://localhost:8787

## Cloudflare settings
Workers & Pages → youthinequity-site → Settings → Build:
- Build command: *(empty)*
- Deploy command: `npx wrangler deploy` (no extra flags)
- Custom domains: `youthinequity.ca` and `www.youthinequity.ca`
