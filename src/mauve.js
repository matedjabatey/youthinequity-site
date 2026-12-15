// Mauve: the Youth in Equity newsroom. Articles live in content/mauve.json
// (edited in Pages CMS → "Home · 3. Mauve (articles)").
import { marked } from "marked";

const esc = (v) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const slugify = (v) =>
  String(v ?? "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

// Articles in editor order (top of the list = featured on the home page).
// Slug falls back to the title; duplicates get -2, -3…
export function articles(mauve) {
  const seen = new Set();
  return (mauve?.articles || [])
    .filter((a) => a && String(a.title || "").trim())
    .map((a) => {
      let base = slugify(a.slug) || slugify(a.title) || "article";
      let slug = base;
      for (let n = 2; seen.has(slug); n++) slug = `${base}-${n}`;
      seen.add(slug);
      return { ...a, slug };
    });
}

export function formatDate(v) {
  const m = String(v ?? "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return "";
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  return `${months[+m[2] - 1]} ${+m[3]}, ${m[1]}`;
}

export function readingTime(html) {
  const words = String(html ?? "").replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

// Article text from the editor can be Markdown (## headings, *italics*, - lists)
// or HTML. Markdown is converted to HTML; HTML passes through. Then it is filtered.
export function articleHtml(body) {
  return sanitizeHtml(marked.parse(String(body ?? ""), { gfm: true, breaks: false }));
}

// ---------- Safe HTML for article bodies ----------
// Keeps ordinary formatting from the editor; drops scripts, styles, event
// handlers and anything else not on this list.
const ALLOWED = {
  p: [], br: [], hr: [], h2: [], h3: [], h4: [],
  strong: [], b: [], em: [], i: [], u: [], s: [], mark: [], sub: [], sup: [],
  ul: [], ol: [], li: [], blockquote: [], code: [], pre: [],
  a: ["href", "title"], img: ["src", "alt", "title"], figure: [], figcaption: [],
  table: [], thead: [], tbody: [], tr: [], th: [], td: [],
};
const VOID = new Set(["br", "hr", "img"]);
const DROP_WITH_CONTENT = new Set(["script", "style", "iframe", "object", "embed", "noscript", "template", "svg", "math", "form", "textarea", "select"]);

const safeUrl = (u, forImg) => {
  const s = String(u).trim();
  if (forImg) return /^(\/|https:)/i.test(s) ? s : "";
  return /^(https?:|mailto:|tel:|\/|#)/i.test(s) ? s : "";
};

export function sanitizeHtml(input) {
  let html = String(input ?? "");
  html = html.replace(/<!--[\s\S]*?-->/g, "");
  for (const t of DROP_WITH_CONTENT) html = html.replace(new RegExp(`<${t}\\b[\\s\\S]*?<\\/${t}\\s*>`, "gi"), "");

  const out = [];
  const open = [];
  const re = /<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>|([^<]+)|(<)/g;
  let m;
  while ((m = re.exec(html))) {
    if (m[3] !== undefined || m[4] !== undefined) {
      // Text: re-escape so stray < or & can't form markup
      const text = (m[3] ?? m[4]).replace(/&(?!(?:[a-zA-Z]+|#\d+|#x[0-9a-fA-F]+);)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      out.push(text);
      continue;
    }
    const tag = m[1].toLowerCase();
    const closing = m[0][1] === "/";
    if (!(tag in ALLOWED)) continue;
    if (closing) {
      const idx = open.lastIndexOf(tag);
      if (idx === -1) continue;
      while (open.length > idx) out.push(`</${open.pop()}>`);
      continue;
    }
    const attrs = [];
    const attrRe = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
    let a;
    while ((a = attrRe.exec(m[2]))) {
      const name = a[1].toLowerCase();
      if (!ALLOWED[tag].includes(name)) continue;
      let val = (a[2] ?? a[3] ?? a[4] ?? "").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
      if (name === "href" || name === "src") {
        val = safeUrl(val, name === "src");
        if (!val) continue;
      }
      attrs.push(`${name}="${esc(val)}"`);
    }
    if (tag === "a" && attrs.some((x) => /^href="https?:/i.test(x)) && !attrs.some((x) => x.includes('href="https://youthinequity.ca'))) {
      attrs.push('target="_blank"', 'rel="noopener"');
    }
    if (tag === "img") {
      if (!attrs.some((x) => x.startsWith("src="))) continue;
      attrs.push('loading="lazy"');
    }
    out.push(`<${tag}${attrs.length ? " " + attrs.join(" ") : ""}>`);
    if (!VOID.has(tag)) open.push(tag);
  }
  while (open.length) out.push(`</${open.pop()}>`);
  return out.join("");
}

// ---------- Page pieces ----------
const ARROW = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;

const imgSrc = (v) => {
  const s = String(v ?? "").trim();
  return /^(\/|https:)/i.test(s) ? esc(s) : "";
};

const metaLine = (a) =>
  [formatDate(a.date), a.author, `${readingTime(a.body)} min read`].filter(Boolean).map(esc).join(' <span aria-hidden="true">·</span> ');

// Home page section: featured (first) article title + Dive In button
export function mauveSection(mauve) {
  const list = articles(mauve);
  if (!list.length) return "";
  const a = list[0];
  const catalogue = mauve.catalogue_label
    ? `<a class="btn btn-ghost" href="/mauve">${esc(mauve.catalogue_label)}</a>`
    : "";
  return `  <section id="mauve" class="mauve">
    <div class="wrap">
      <div class="mauve-card">
        <div class="mauve-brand">
          <span class="mauve-word">${esc(mauve.eyebrow || "Mauve")}</span>
          ${mauve.tagline ? `<span class="mauve-tagline">${esc(mauve.tagline)}</span>` : ""}
        </div>
        <div class="mauve-feature">
          <p class="mauve-meta">${metaLine(a)}</p>
          <h2 class="mauve-title"><a href="/mauve/${esc(a.slug)}">${esc(a.title)}</a></h2>
          ${a.excerpt ? `<p class="mauve-excerpt">${esc(a.excerpt)}</p>` : ""}
          <div class="mauve-actions">
            <a class="btn" href="/mauve/${esc(a.slug)}">${esc(mauve.dive_in_label || "Dive In")} ${ARROW}</a>
            ${catalogue}
          </div>
        </div>
      </div>
    </div>
  </section>`;
}

// /mauve/<slug>
export function articleBody(mauve, a, list) {
  const cover = imgSrc(a.cover);
  const others = list.filter((x) => x.slug !== a.slug).slice(0, 3);
  const moreBlock = others.length
    ? `
      <aside class="more-stories">
        <p class="eyebrow">More from ${esc(mauve.eyebrow || "Mauve")}</p>
        <div class="story-list">
${others.map((o) => storyItem(o)).join("\n")}
        </div>
      </aside>`
    : "";
  return `  <article class="article">
    <header class="article-head">
      <div class="wrap narrow">
        <a class="back-link" href="/mauve">← ${esc(mauve.catalogue_heading || "Catalogue")}</a>
        <p class="eyebrow">${esc(mauve.eyebrow || "Mauve")}${mauve.tagline ? ` · ${esc(mauve.tagline)}` : ""}</p>
        <h1>${esc(a.title)}</h1>
        ${a.excerpt ? `<p class="lead">${esc(a.excerpt)}</p>` : ""}
        <p class="article-meta">${metaLine(a)}</p>
      </div>
    </header>
    ${cover ? `<div class="wrap narrow"><img class="article-cover" src="${cover}" alt=""></div>` : ""}
    <div class="wrap narrow">
      <div class="prose">
${articleHtml(a.body)}
      </div>
      <div class="article-end">
        <a class="btn btn-ghost" href="/#mauve">← Back to ${esc(mauve.eyebrow || "Mauve")}</a>
        <a class="btn" href="/#join">Join the newsletter</a>
      </div>${moreBlock}
    </div>
  </article>`;
}

function storyItem(a) {
  return `          <a class="story" href="/mauve/${esc(a.slug)}">
            <span class="story-meta">${esc(formatDate(a.date))}</span>
            <span class="story-title">${esc(a.title)}</span>
            ${a.excerpt ? `<span class="story-excerpt">${esc(a.excerpt)}</span>` : ""}
          </a>`;
}

// /mauve — the catalogue: every article as a rounded square tile
export function indexBody(mauve, list) {
  const tiles = list
    .map(
      (a, i) => `        <a class="tile tile-${i % 3}" href="/mauve/${esc(a.slug)}">
          <span class="tile-top">
            <span class="tile-num">${String(i + 1).padStart(2, "0")}</span>
            ${a.date ? `<span class="tile-date">${esc(formatDate(a.date))}</span>` : ""}
          </span>
          <h2 class="tile-title">${esc(a.title)}</h2>
          <span class="tile-read">Read ${ARROW}</span>
        </a>`
    )
    .join("\n");
  return `  <section class="catalogue">
    <div class="wrap">
      <a class="back-link" href="/#mauve">← ${esc(mauve.eyebrow || "Mauve")}</a>
      <div class="catalogue-head">
        <p class="eyebrow">${esc(mauve.eyebrow || "Mauve")}${mauve.tagline ? ` · ${esc(mauve.tagline)}` : ""}</p>
        <h1>${esc(mauve.catalogue_heading || "Catalogue")}</h1>
        <p class="catalogue-count">${list.length} ${list.length === 1 ? "article" : "articles"}</p>
      </div>
      <div class="tile-grid">
${tiles || `        <p class="empty-note">New stories are on the way.</p>`}
      </div>
    </div>
  </section>`;
}
