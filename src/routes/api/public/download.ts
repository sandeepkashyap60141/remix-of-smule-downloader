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

        const upstream = await fetch(to, {
          headers: {
            "user-agent":
              "Mozilla/5.0 (compatible; SmuleGrab/1.0; +https://smule.com)",
            accept: "*/*",
          },
          redirect: "follow",
        });

        if (!upstream.ok || !upstream.body) {
          return new Response(`Upstream ${upstream.status}`, { status: 502 });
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
        const len = upstream.headers.get("content-length");
        if (len) headers.set("content-length", len);
        headers.set("cache-control", "no-store");
        headers.set("x-content-type-options", "nosniff");

        return new Response(upstream.body, { status: 200, headers });
      },
    },
  },
});
