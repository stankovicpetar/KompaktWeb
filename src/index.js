
import { onRequestPost } from "../functions/api/contact.js";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Jedna kanonska adresa za Google: https, bez www, bez .html (301 = trajno).
    // Važi samo za produkcijski domen, da lokalni razvoj i preview rade normalno.
    if (url.hostname === "kompaktweb.rs" || url.hostname === "www.kompaktweb.rs") {
      const target = new URL(url);
      target.protocol = "https:";
      target.hostname = "kompaktweb.rs";
      if (target.pathname.endsWith("/index.html")) {
        target.pathname = target.pathname.slice(0, -"index.html".length);
      } else if (target.pathname.endsWith(".html")) {
        target.pathname = target.pathname.slice(0, -".html".length);
      }
      if (target.href !== url.href && request.method !== "POST") {
        return Response.redirect(target.href, 301);
      }
    }

    // Kontakt API
    if (url.pathname === "/api/contact") {
      if (request.method !== "POST") {
        return new Response(
          JSON.stringify({
            error: "Method Not Allowed"
          }),
          {
            status: 405,
            headers: {
              "Content-Type": "application/json",
              "Allow": "POST"
            }
          }
        );
      }

      return onRequestPost({ request, env });
    }

    // Ostale nepoznate API rute
    if (url.pathname.startsWith("/api/")) {
      return new Response(
        JSON.stringify({ error: "API ruta ne postoji." }),
        {
          status: 404,
          headers: {
            "Content-Type": "application/json"
          }
        }
      );
    }

    // HTML, CSS, slike i frontend JavaScript
    const response = await env.ASSETS.fetch(request);
    if (url.protocol !== "https:") return response;

    // HSTS: browseri posle prve posete idu direktno na https
    const headers = new Headers(response.headers);
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
  }
};
