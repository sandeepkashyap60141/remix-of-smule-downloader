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

        const headers = new Headers();
        headers.set("content-type", ct);
        headers.set(
          "content-disposition",
          `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        );
        const cl = upstream.headers.get("content-length");
        if (cl) headers.set("content-length", cl);
        const cr = upstream.headers.get("content-range");
        if (cr) headers.set("content-range", cr);
        const ar = upstream.headers.get("accept-ranges");
        headers.set("accept-ranges", ar || "bytes");
        headers.set("cache-control", "no-store");
        headers.set("x-content-type-options", "nosniff");
        headers.set("access-control-allow-origin", "*");

        // Stream the body straight through — no buffering. This lets large
        // videos complete reliably on edge runtimes and gives real browser
        // progress instead of a stuck "Resume" state.
        return new Response(upstream.body, { status: upstream.status, headers });


      },
    },
  },
});
