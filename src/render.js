// Builds the site's HTML from the content files in /content.
// Edit text in /content (or in Pages CMS), not here.

const esc = (v) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// Allow only safe link targets (page paths, #anchors, http(s), mailto, tel).
const href = (v, fallback = "#") => {
  const s = String(v ?? "").trim();
  if (!s) return fallback;
  if (/^(https?:|mailto:|tel:|\/|#)/i.test(s)) return esc(s);
  return fallback;
};

const imgSrc = (v) => {
  const s = String(v ?? "").trim();
  return /^(\/|https:)/i.test(s) ? esc(s) : "";
};

const initials = (name) =>
  String(name ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

import { ASSET_VERSION } from "./version.js";
import { articles, mauveSection, articleBody, indexBody } from "./mauve.js";

const visible = (section) => section && section.show !== false;

// Accepts any normal YouTube link (watch?v=, youtu.be/, shorts/, embed/, live/) and returns the video ID.
const youtubeId = (v) => {
  const s = String(v ?? "").trim();
  const m =
    s.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/) ||
    s.match(/^([A-Za-z0-9_-]{11})$/);
  return m ? m[1] : "";
};

const IG_ICON = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.75" y="2.75" width="18.5" height="18.5" rx="5.25"/><circle cx="12" cy="12" r="4.25"/><circle cx="17.4" cy="6.6" r="0.6" fill="currentColor" stroke="none"/></svg>`;

const igLink = (s, extra = "") => {
  const u = String(s.instagram_url ?? "").trim();
  if (!/^https:\/\//i.test(u)) return "";
  return `<a class="ig-link${extra}" href="${esc(u)}" target="_blank" rel="noopener" aria-label="${esc(s.site_title)} on Instagram">${IG_ICON}</a>`;
};

const PLAY_ICON = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>`;

function layout({ c, title, description, canonicalPath, body, ogImage, ogType }) {
  const s = c.settings;
  const fullTitle = title ? `${title} · ${s.site_title}` : s.site_title;
  const url = `https://youthinequity.ca${canonicalPath}`;
  const desc = description || s.site_description;

  const nav = [
    visible(c.media) && ["/#media", "Media"],
    visible(c.programs) && ["/#programs", "Programs"],
    visible(c.events) && ["/#events", "Events"],
    visible(c.team) && ["/#team", "Team"],
  ].filter(Boolean);

  const footLinks = [...nav, visible(c.join) && ["/#join", "Join us"]].filter(Boolean);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(fullTitle)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${esc(url)}">
  <meta property="og:title" content="${esc(fullTitle)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${esc(url)}">
  <meta property="og:type" content="${ogType || "website"}">
  <meta property="og:image" content="${esc(ogImage ? (ogImage.startsWith("/") ? "https://youthinequity.ca" + ogImage : ogImage) : "https://youthinequity.ca/assets/favicon.png")}">
  <meta name="theme-color" content="#05070d">
  <link rel="icon" type="image/png" href="/assets/favicon.png">
  <link rel="apple-touch-icon" href="/assets/favicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Gloock&display=swap" rel="stylesheet">
  <link href="https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600&f[]=clash-grotesk@500,600,700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/styles.css?v=${ASSET_VERSION}">
</head>
<body>

<header class="site-header">
  <div class="wrap">
    <a class="brand" href="/" aria-label="${esc(s.site_title)} home"><img src="/assets/logo-white.png" alt="${esc(s.site_title)}" width="633" height="81"></a>
    <nav class="nav" aria-label="Main">
${nav.map(([h, l]) => `      <a class="hide-sm" href="${h}">${l}</a>`).join("\n")}
      ${visible(c.join) ? `<a class="btn btn-sm" href="/#join">Join us</a>` : ""}
      ${igLink(s, " ig-header")}
    </nav>
  </div>
</header>

<main>
${body}
</main>

<footer class="site-footer">
  <div class="wrap">
    <a class="foot-brand" href="/">
      <img class="badge" src="/assets/favicon.png" alt="" width="48" height="48">
      <img class="word" src="/assets/logo-white.png" alt="${esc(s.site_title)}" width="633" height="81">
    </a>
    <nav class="foot-links" aria-label="Footer">
${footLinks.map(([h, l]) => `      <a href="${h}">${l}</a>`).join("\n")}
      <a href="mailto:${esc(s.contact_email)}">${esc(s.contact_email)}</a>
      ${igLink(s, " ig-footer")}
    </nav>
    <p class="copyright">© <span id="year">${new Date().getFullYear()}</span> ${esc(s.footer_text)}</p>
  </div>
</footer>

<script src="/assets/site.js?v=${ASSET_VERSION}" defer></script>
</body>
</html>
`;
}

function sectionHead(sec) {
  return `      <div class="section-head">
        ${sec.eyebrow ? `<p class="eyebrow">${esc(sec.eyebrow)}</p>` : ""}
        <h2>${esc(sec.heading)}</h2>
        ${sec.subheading ? `<p>${esc(sec.subheading)}</p>` : ""}
      </div>`;
}

function homeBody(c) {
  const { hero, media, mauve, mission, programs, events, team, partners, join, settings } = c;
  const out = [];
  const featured = visible(mauve) ? articles(mauve)[0] : null;
  const articleButton =
    featured && hero.article_button_label
      ? `<a class="btn btn-ghost" href="/mauve/${esc(featured.slug)}">${esc(hero.article_button_label)}</a>`
      : "";
  const filmButton =
    visible(media) && hero.film_button_label
      ? `<a class="btn btn-ghost" href="#media">${esc(hero.film_button_label)}</a>`
      : "";

  out.push(`  <section class="hero">
    <div class="wrap hero-grid">
      ${hero.eyebrow ? `<p class="eyebrow">${esc(hero.eyebrow)}</p>` : ""}
      <h1>${esc(hero.headline)}${hero.headline_highlight ? ` <span class="accent">${esc(hero.headline_highlight)}</span>` : ""}</h1>
      ${hero.intro ? `<p class="lead">${esc(hero.intro)}</p>` : ""}
      <div class="hero-actions">
        ${hero.primary_button_label ? `<a class="btn" href="${href(hero.primary_button_link)}">${esc(hero.primary_button_label)}</a>` : ""}
        ${hero.secondary_button_label ? `<a class="btn btn-ghost" href="${href(hero.secondary_button_link)}">${esc(hero.secondary_button_label)}</a>` : ""}
        ${filmButton}
        ${articleButton}
      </div>
    </div>
  </section>`);

  if (visible(media)) {
    const id = youtubeId(media.youtube_url);
    const player = id
      ? `<iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0" title="${esc(media.video_title || media.heading)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`
      : `<div class="video-placeholder">
          <span class="play-circle">${PLAY_ICON}</span>
          <p class="ph-title">${esc(media.placeholder_heading)}</p>
          ${media.placeholder_text ? `<p class="ph-text">${esc(media.placeholder_text)}</p>` : ""}
        </div>`;
    out.push(`  <section id="media" class="media">
    <div class="wrap">
${sectionHead(media)}
      <div class="video-frame">
        ${player}
      </div>
    </div>
  </section>`);
  }

  if (visible(mauve)) {
    const section = mauveSection(mauve);
    if (section) out.push(section);
  }

  if (visible(mission)) {
    out.push(`  <div class="mission">
    <div class="wrap">
      <p>${mission.highlight_word ? `<strong class="accent">${esc(mission.highlight_word)}</strong> ` : ""}${esc(mission.statement)}</p>
    </div>
  </div>`);
  }

  if (visible(programs)) {
    const cards = (programs.programs || [])
      .map(
        (p, i) => `        <a class="card${p.featured ? " featured" : ""}" href="${href(p.link)}">
          ${p.tag ? `<span class="tag">${esc(p.tag)}</span>` : (p.coming_soon !== undefined ? `<span class="tag">${p.coming_soon ? "Coming soon" : "Available"}</span>` : "")}
          <span class="num">${String(i + 1).padStart(2, "0")}</span>
          <h3>${esc(p.title)}</h3>
          <p>${esc(p.description)}</p>
          ${p.link_label ? `<span class="more">${esc(p.link_label)} →</span>` : ""}
        </a>`
      )
      .join("\n");
    out.push(`  <section id="programs">
    <div class="wrap">
${sectionHead(programs)}
      <div class="grid-3">
${cards}
      </div>
    </div>
  </section>`);
  }

  if (visible(events)) {
    const list = (events.events || [])
      .map(
        (e) => `      <article class="event">
        <div class="event-date">
          <div class="month">${esc(e.date)}</div>
          ${e.location ? `<div class="meta">${esc(e.location)}</div>` : ""}
        </div>
        <div>
          <h3>${esc(e.title)}</h3>
          <p>${esc(e.description)}</p>
        </div>
        ${e.button_label ? `<a class="btn btn-ghost" href="${href(e.button_link)}">${esc(e.button_label)}</a>` : "<span></span>"}
      </article>`
      )
      .join("\n");
    out.push(`  <section id="events" class="alt">
    <div class="wrap">
${sectionHead(events)}
      <div class="event-list">
${list || `      <p class="empty-note">New events are coming soon. Join the newsletter to hear first.</p>`}
      </div>
    </div>
  </section>`);
  }

  if (visible(team)) {
    const cards = (team.members || [])
      .map((m) => {
        const photo = imgSrc(m.photo);
        const avatar = photo
          ? `<img class="avatar photo" src="${photo}" alt="${esc(m.name)}" loading="lazy">`
          : m.open_role
            ? `<div class="avatar empty" aria-hidden="true">+</div>`
            : `<div class="avatar" aria-hidden="true">${esc(initials(m.name))}</div>`;
        return `        <div class="card">
          ${avatar}
          <span class="role">${esc(m.role)}</span>
          <h3>${esc(m.name)}</h3>
          <p>${esc(m.bio)}</p>
        </div>`;
      })
      .join("\n");
    out.push(`  <section id="team" class="team">
    <div class="wrap">
${sectionHead(team)}
      <div class="grid-3">
${cards}
      </div>
    </div>
  </section>`);
  }

  if (visible(partners)) {
    const logos = (partners.logos || []).filter((l) => imgSrc(l.logo));
    const logoRow = logos.length
      ? `
      <div class="logo-row">
${logos
  .map((l) => {
    const img = `<img src="${imgSrc(l.logo)}" alt="${esc(l.name)}" loading="lazy">`;
    return `        ${l.link ? `<a href="${href(l.link)}" target="_blank" rel="noopener">${img}</a>` : img}`;
  })
  .join("\n")}
      </div>`
      : "";
    out.push(`  <section id="partners" class="alt">
    <div class="wrap">
      ${partners.eyebrow ? `<p class="eyebrow">${esc(partners.eyebrow)}</p>` : ""}
      <div class="partners-box">
        <p>${esc(partners.statement)}</p>
        ${partners.button_label ? `<a class="btn" href="${href(partners.button_link)}">${esc(partners.button_label)}</a>` : ""}
      </div>${logoRow}
    </div>
  </section>`);
  }

  if (visible(join)) {
    const who = (join.audiences || []).filter(Boolean).map((a) => `<span>${esc(a)}</span>`).join("");
    out.push(`  <section id="join">
    <div class="wrap join-grid">
      <div class="join-copy">
        ${join.eyebrow ? `<p class="eyebrow">${esc(join.eyebrow)}</p>` : ""}
        <h2>${esc(join.heading)}</h2>
        <p>${esc(join.text)}</p>
        ${who ? `<div class="who">${who}</div>` : ""}
        <p class="contact-line">Questions? Email <a href="mailto:${esc(settings.contact_email)}">${esc(settings.contact_email)}</a></p>
      </div>
      <div class="newsletter">
        <h3>${esc(join.newsletter_heading)}</h3>
        <p>${esc(join.newsletter_text)}</p>
        <form id="newsletter-form" novalidate data-endpoint="${esc(settings.newsletter_endpoint)}" data-email="${esc(settings.contact_email)}">
          <label class="hp" aria-hidden="true">Leave blank <input type="text" name="_gotcha" tabindex="-1" autocomplete="off"></label>
          <input type="text" name="name" placeholder="First name" autocomplete="given-name" aria-label="First name">
          <input type="email" name="email" placeholder="Email address" autocomplete="email" required aria-label="Email address">
          <button class="btn" type="submit">${esc(join.newsletter_button || "Subscribe")}</button>
          <p class="form-note" role="status" aria-live="polite"></p>
        </form>
      </div>
    </div>
  </section>`);
  }

  return out.join("\n\n");
}

function simplePage(p) {
  return `  <section class="center-page">
    <div class="wrap">
      ${p.eyebrow ? `<p class="eyebrow">${esc(p.eyebrow)}</p>` : ""}
      <h1>${esc(p.headline)}${p.headline_highlight ? ` <span class="accent">${esc(p.headline_highlight)}</span>` : ""}</h1>
      ${p.intro ? `<p class="lead">${esc(p.intro)}</p>` : ""}
      <div class="hero-actions">
        ${p.primary_button_label ? `<a class="btn" href="${href(p.primary_button_link)}">${esc(p.primary_button_label)}</a>` : ""}
        ${p.secondary_button_label ? `<a class="btn btn-ghost" href="${href(p.secondary_button_link)}">${esc(p.secondary_button_label)}</a>` : ""}
      </div>
    </div>
  </section>`;
}

export function renderPage(path, c) {
  if (visible(c.mauve) && (path === "/mauve" || path.startsWith("/mauve/"))) {
    const list = articles(c.mauve);
    if (path === "/mauve") {
      return {
        status: 200,
        html: layout({ c, title: `${c.mauve.catalogue_heading || "Catalogue"} · ${c.mauve.eyebrow || "Mauve"}`, description: `Every article from ${c.mauve.eyebrow || "Mauve"}, ${String(c.mauve.tagline || "").trim()}.`, canonicalPath: "/mauve", body: indexBody(c.mauve, list) }),
      };
    }
    const a = list.find((x) => x.slug === path.slice("/mauve/".length));
    if (a) {
      return {
        status: 200,
        html: layout({
          c,
          title: a.title,
          description: a.excerpt,
          canonicalPath: `/mauve/${a.slug}`,
          ogImage: a.cover,
          ogType: "article",
          body: articleBody(c.mauve, a, list),
        }),
      };
    }
  }
  switch (path) {
    case "/":
      return { status: 200, html: layout({ c, title: "", canonicalPath: "/", body: homeBody(c) }) };
    case "/smonii":
      return {
        status: 200,
        html: layout({ c, title: c.smonii.page_title, description: c.smonii.description, canonicalPath: "/smonii", body: simplePage(c.smonii) }),
      };
    case "/coming-soon":
      return {
        status: 200,
        html: layout({ c, title: c.comingSoon.page_title, description: c.comingSoon.description, canonicalPath: "/coming-soon", body: simplePage(c.comingSoon) }),
      };
    default:
      return {
        status: 404,
        html: layout({
          c,
          title: "Page not found",
          description: "Page not found.",
          canonicalPath: "/",
          body: simplePage({
            eyebrow: "404",
            headline: "Page not found.",
            intro: "The page you’re looking for doesn’t exist or has moved.",
            primary_button_label: "Back home",
            primary_button_link: "/",
          }),
        }),
      };
  }
}

export function sitemap(c) {
  const paths = ["/", "/smonii"];
  if (visible(c.mauve)) {
    const list = articles(c.mauve);
    if (list.length) paths.push("/mauve", ...list.map((a) => `/mauve/${a.slug}`));
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>https://youthinequity.ca${p}</loc></url>`).join("\n")}
</urlset>
`;
}
