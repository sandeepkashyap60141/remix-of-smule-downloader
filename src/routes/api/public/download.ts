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

        // Smule's `redir` endpoint gates non-bot UAs with a Cloudflare
        // challenge — Googlebot passes through to the real CDN. Try bot UAs
        // first, fall back to a browser UA for direct-CDN URLs.
        const uas = [
          "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
          "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        ];

        let upstream: Response | null = null;
        let lastStatus = 0;
        for (const ua of uas) {
          try {
            const r = await fetch(to, {
              headers: {
                "user-agent": ua,
                accept: "*/*",
                "accept-language": "en-US,en;q=0.9",
                referer: "https://www.smule.com/",
                // Forward Range so browsers can resume/seek
                ...(request.headers.get("range")
                  ? { range: request.headers.get("range")! }
                  : {}),
              },
              redirect: "follow",
            });
            lastStatus = r.status;
            const ct = r.headers.get("content-type") || "";
            if ((r.ok || r.status === 206) && !/text\/html/i.test(ct) && r.body) {
              upstream = r;
              break;
            }
            try { await r.arrayBuffer(); } catch {}
          } catch (e) {
            console.error("download proxy fetch attempt failed", e);
          }
        }

        if (!upstream || !upstream.body) {
          console.error("download proxy: all UAs blocked", lastStatus, to);
          return new Response(`Upstream ${lastStatus || 502}`, { status: 502 });
        }

        const ct = upstream.headers.get("content-type") || (kind === "video" ? "video/mp4" : "audio/mp4");
        const ext = audioOnly ? "m4a" : kind === "video" ? "mp4" : /mpeg/i.test(ct) ? "mp3" : "m4a";
        const filename = sanitizeFilename(title, ext);

        const hadRange = !!request.headers.get("range");
        const headers = new Headers();
        headers.set("content-type", ct);
        headers.set(
          "content-disposition",
          `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        );
        const cl = upstream.headers.get("content-length");
        // Only forward content-length if it's a real number — otherwise the
        // browser expects that many bytes and shows "Resume" when the stream
        // ends short (common on chunked upstreams).
        if (cl && /^\d+$/.test(cl)) headers.set("content-length", cl);
        if (hadRange) {
          const cr = upstream.headers.get("content-range");
          if (cr) headers.set("content-range", cr);
        }
        headers.set("accept-ranges", "bytes");
        headers.set("cache-control", "no-store");
        headers.set("x-content-type-options", "nosniff");
        headers.set("access-control-allow-origin", "*");

        // Force 200 for full downloads — some upstreams reply 206 even with
        // no Range, which makes browsers treat the file as partial and offer
        // a broken "Resume" instead of finishing.
        const status = hadRange && upstream.status === 206 ? 206 : 200;
        return new Response(upstream.body, { status, headers });


      },
    },
  },
});
