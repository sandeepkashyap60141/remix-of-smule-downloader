import { createFileRoute } from "@tanstack/react-router";

function sanitizeFilename(name: string, ext: string) {
  const base = (name || "smule")
    .replace(/[\\/:*?"<>|\r\n\t]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120) || "smule";
  return `${base}.${ext}`;
}

export const Route = createFileRoute("/api/public/download")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const to = url.searchParams.get("to") || "";
        const title = url.searchParams.get("title") || "smule";
        const kind = url.searchParams.get("kind") === "video" ? "video" : "audio";
        const audioOnly = url.searchParams.get("audio") === "1";

        if (!/^https?:\/\//i.test(to)) {
          return new Response("Missing or invalid `to`", { status: 400 });
        }
        // Only allow Smule CDN hosts
        try {
          const host = new URL(to).hostname;
          if (!/(^|\.)smule\.com$|(^|\.)smule-cdn\.com$|smule/i.test(host)) {
            return new Response("Host not allowed", { status: 400 });
          }
        } catch {
          return new Response("Bad URL", { status: 400 });
        }

        let upstream: Response;
        try {
          upstream = await fetch(to, {
            headers: {
              "user-agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
              accept: "*/*",
              "accept-language": "en-US,en;q=0.9",
              referer: "https://www.smule.com/",
              origin: "https://www.smule.com",
            },
            redirect: "follow",
          });
        } catch (e) {
          console.error("download proxy fetch failed", e);
          // Fallback: redirect the browser directly to the CDN URL so the user still gets the file
          return Response.redirect(to, 302);
        }

        if (!upstream.ok) {
          console.error("download proxy upstream not ok", upstream.status, to);
          return new Response(`Upstream ${upstream.status}`, { status: 502 });
        }

        // Buffer the full body — streaming with pass-through content-length
        // can result in empty files on some edge runtimes.
        const buf = await upstream.arrayBuffer();
        if (!buf.byteLength) {
          console.error("download proxy empty body", to);
          return new Response("Empty upstream body", { status: 502 });
        }

        const ct = upstream.headers.get("content-type") || (kind === "video" ? "video/mp4" : "audio/mp4");
        const ext = audioOnly ? "m4a" : kind === "video" ? "mp4" : /mpeg/i.test(ct) ? "mp3" : "m4a";
        const filename = sanitizeFilename(title, ext);

        const headers = new Headers();
        headers.set("content-type", ct);
        headers.set(
          "content-disposition",
          `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        );
        headers.set("content-length", String(buf.byteLength));
        headers.set("cache-control", "no-store");
        headers.set("x-content-type-options", "nosniff");
        headers.set("access-control-allow-origin", "*");

        return new Response(buf, { status: 200, headers });

      },
    },
  },
});
