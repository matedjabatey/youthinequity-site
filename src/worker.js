// Serves youthinequity.ca. Files in /public (CSS, images) are served directly by
// Cloudflare; every other request is rendered here from the /content files.
import settings from "../content/settings.json";
import hero from "../content/hero.json";
import media from "../content/media.json";
import mauve from "../content/mauve.json";
import mission from "../content/mission.json";
import programs from "../content/programs.json";
import events from "../content/events.json";
import team from "../content/team.json";
import partners from "../content/partners.json";
import join from "../content/join.json";
import smonii from "../content/smonii.json";
import comingSoon from "../content/coming-soon.json";
import { renderPage, sitemap } from "./render.js";

const content = { settings, hero, media, mauve, mission, programs, events, team, partners, join, smonii, comingSoon };

export default {
  async fetch(request) {
    const url = new URL(request.url);

    // Send www.youthinequity.ca to youthinequity.ca so there's one main address.
    if (url.hostname === "www.youthinequity.ca") {
      url.hostname = "youthinequity.ca";
      return Response.redirect(url.toString(), 301);
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
    }

    // Normalise /smonii/ -> /smonii (and /index.html -> /)
    let path = url.pathname.replace(/\/index\.html$/, "/");
    if (path.length > 1 && path.endsWith("/")) {
      url.pathname = path.slice(0, -1);
      return Response.redirect(url.toString(), 301);
    }

    if (path === "/sitemap.xml") {
      return new Response(sitemap(content), { headers: { "Content-Type": "application/xml; charset=utf-8" } });
    }

    const { status, html } = renderPage(path, content);
    return new Response(request.method === "HEAD" ? null : html, {
      status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=0, must-revalidate",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "strict-origin-when-cross-origin",
      },
    });
  },
};
