import { createServerFn } from "@tanstack/react-start";

const BOT_UA =
  "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";

const decode = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

function pickMeta(html: string, key: string, attr: "property" | "name"): string | null {
  // matches <meta property="og:x" content="..."> in any attr order
  const re = new RegExp(
    `<meta[^>]*${attr}=["']${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'][^>]*>`,
    "i",
  );
  const tag = html.match(re)?.[0];
  if (!tag) return null;
  const content = tag.match(/content=["']([^"']+)["']/i)?.[1];
  return content ? decode(content) : null;
}

async function botFetch(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: {
      "user-agent": BOT_UA,
      accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
      "accept-language": "en-US,en;q=0.9",
    },
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`Upstream ${res.status}`);
  return await res.text();
}

export const resolveSmule = createServerFn({ method: "POST" })
  .inputValidator((input: { url: string }) => {
    if (!input?.url || typeof input.url !== "string") throw new Error("URL required");
    const u = input.url.trim();
    if (!/^https?:\/\/(www\.)?smule\.com\//i.test(u)) throw new Error("Not a Smule URL");
    return { url: u };
  })
  .handler(async ({ data }) => {
    // Step 1 — fetch the recording page, read og:video:secure_url (iframe URL)
    const pageHtml = await botFetch(data.url);
    const title = pickMeta(pageHtml, "og:title", "property")?.replace(/\s*\|\s*Smule\s*$/i, "") ?? "Smule performance";
    const thumbnail = pickMeta(pageHtml, "og:image", "property") ?? "";
    const iframeUrl = pickMeta(pageHtml, "og:video:secure_url", "property");
    if (!iframeUrl) throw new Error("Could not find embed URL on page");

    // Step 2 — fetch the iframe page, read twitter:player:stream (final media URL)
    const frameHtml = await botFetch(iframeUrl);
    const streamUrl = pickMeta(frameHtml, "twitter:player:stream", "name");
    const contentType =
      pickMeta(frameHtml, "twitter:player:stream:content_type", "name") ?? "video/mp4";
    if (!streamUrl) throw new Error("Could not find stream URL in embed");

    const isVideo = /video\//i.test(contentType);
    return {
      title,
      thumbnail,
      iframeUrl,
      streamUrl,
      contentType,
      kind: isVideo ? ("video" as const) : ("audio" as const),
    };
  });
