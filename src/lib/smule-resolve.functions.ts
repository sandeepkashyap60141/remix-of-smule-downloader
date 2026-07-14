import { createServerFn } from "@tanstack/react-start";

const BOT_UA =
  "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
const FB_UA = "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)";
const TWITTER_UA = "Twitterbot/1.0";
const DISCORD_UA = "Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)";
const BING_UA =
  "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)";

const decode = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\\u002F/gi, "/")
    .replace(/\\\//g, "/");

/** Method A — strict attr-order meta tag match */
function metaByAttr(html: string, key: string, attr: "property" | "name"): string | null {
  const re = new RegExp(
    `<meta[^>]*${attr}=["']${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'][^>]*>`,
    "i",
  );
  const tag = html.match(re)?.[0];
  if (!tag) return null;
  const content = tag.match(/content=["']([^"']+)["']/i)?.[1];
  return content ? decode(content) : null;
}

/** Method B — reversed attribute order (content before property/name) */
function metaReversed(html: string, key: string): string | null {
  const re = new RegExp(
    `<meta[^>]*content=["']([^"']+)["'][^>]*(?:property|name)=["']${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']`,
    "i",
  );
  return html.match(re)?.[1] ? decode(html.match(re)![1]) : null;
}

/** Method C — any meta with that key regardless of attribute order */
function metaAny(html: string, key: string): string | null {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`<meta\\b[^>]*\\b(?:property|name)=["']${escaped}["'][^>]*>`, "i");
  const tag = html.match(re)?.[0];
  if (!tag) return null;
  return tag.match(/content=["']([^"']+)["']/i)?.[1] ?? null;
}

/** Method D — link rel= (used for some image variants) */
function linkRel(html: string, rel: string): string | null {
  const re = new RegExp(`<link[^>]*rel=["']${rel}["'][^>]*>`, "i");
  const tag = html.match(re)?.[0];
  if (!tag) return null;
  const href = tag.match(/href=["']([^"']+)["']/i)?.[1];
  return href ? decode(href) : null;
}

function pickMeta(html: string, keys: string[], attr: "property" | "name" = "property"): string | null {
  for (const k of keys) {
    const v = metaByAttr(html, k, attr) || metaReversed(html, k) || metaAny(html, k);
    if (v) return v;
  }
  return null;
}

/** Fallback — scan inline JSON / script blobs for a matching URL pattern */
function scanForUrl(html: string, patterns: RegExp[]): string | null {
  for (const re of patterns) {
    const m = html.match(re);
    if (m?.[1]) return decode(m[1]);
  }
  return null;
}

async function fetchWith(url: string, ua: string): Promise<string> {
  const res = await fetch(url, {
    headers: {
      "user-agent": ua,
      accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "accept-language": "en-US,en;q=0.9",
      "accept-encoding": "gzip, deflate, br",
      "cache-control": "no-cache",
      pragma: "no-cache",
      "upgrade-insecure-requests": "1",
    },
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`Upstream ${res.status}`);
  return await res.text();
}

/** Reader-proxy fallback — bypasses origin IP blocks. Retries on 429. */
async function fetchViaReader(url: string): Promise<string> {
  const proxyUrl = `https://r.jina.ai/${url}`;
  const jinaKey = process.env.JINA_API_KEY;
  for (let attempt = 0; attempt < 3; attempt++) {
    const headers: Record<string, string> = {
      "x-return-format": "html",
      "user-agent": BROWSER_UA,
      accept: "text/html,*/*;q=0.8",
    };
    if (jinaKey) headers.authorization = `Bearer ${jinaKey}`;
    const res = await fetch(proxyUrl, { headers, redirect: "follow" });
    if (res.ok) return await res.text();
    if (res.status === 429 || res.status >= 500) {
      await new Promise((r) => setTimeout(r, 700 + attempt * 800));
      continue;
    }
    throw new Error(`Reader ${res.status}`);
  }
  throw new Error("Reader busy");
}

/** Google web cache — usually reachable when origin blocks Worker IPs */
async function fetchViaGoogleCache(url: string): Promise<string> {
  const proxyUrl = `https://webcache.googleusercontent.com/search?q=cache:${encodeURIComponent(url)}`;
  const res = await fetch(proxyUrl, {
    headers: { "user-agent": BROWSER_UA, accept: "text/html,*/*;q=0.8" },
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`Cache ${res.status}`);
  return await res.text();
}

/** Try direct UAs first, then reader proxies with retry, then Google cache */
async function robustFetch(url: string): Promise<string> {
  const uas = [BOT_UA, BING_UA, TWITTER_UA, DISCORD_UA, FB_UA, BROWSER_UA];
  let lastErr: unknown = null;
  for (const ua of uas) {
    try {
      const html = await fetchWith(url, ua);
      if (html && html.length > 500) return html;
    } catch (e) {
      lastErr = e;
    }
  }
  try {
    const html = await fetchViaReader(url);
    if (html && html.length > 500) return html;
  } catch (e) {
    lastErr = e;
  }
  try {
    const html = await fetchViaGoogleCache(url);
    if (html && html.length > 500) return html;
  } catch (e) {
    lastErr = e;
  }
  throw lastErr instanceof Error ? lastErr : new Error("Could not load page");
}

export const resolveSmule = createServerFn({ method: "POST" })
  .validator((input: { url: string }) => {
    if (!input?.url || typeof input.url !== "string") throw new Error("URL required");
    const u = input.url.trim();
    if (!/^https?:\/\/(www\.)?smule\.com\//i.test(u)) throw new Error("Not a Smule URL");
    return { url: u };
  })
  .handler(async ({ data }) => {
    // Step 1 — fetch the recording page
    let pageHtml: string;
    try {
      pageHtml = await robustFetch(data.url);
    } catch (e) {
      console.error("[smule-resolve] page fetch failed", data.url, e);
      throw new Error("Could not reach Smule right now. Try again.");
    }
    console.log("[smule-resolve] page fetched", data.url, "len", pageHtml.length);

    const title =
      pickMeta(pageHtml, ["og:title", "twitter:title"], "property") ||
      pickMeta(pageHtml, ["twitter:title"], "name") ||
      pageHtml.match(/<title>([^<]+)<\/title>/i)?.[1] ||
      "Smule performance";

    const thumbnail =
      pickMeta(pageHtml, ["og:image:secure_url", "og:image", "twitter:image"], "property") ||
      pickMeta(pageHtml, ["twitter:image"], "name") ||
      linkRel(pageHtml, "image_src") ||
      "";

    // Locate the embed URL via multiple strategies. Prefer og:video (real
    // /frame/box iframe) over any inline /s/oembed metadata endpoint.
    const iframeUrl =
      pickMeta(pageHtml, ["og:video:secure_url", "og:video:url", "og:video"], "property") ||
      pickMeta(pageHtml, ["twitter:player"], "name") ||
      scanForUrl(pageHtml, [
        /"(https?:\/\/(?:www\.)?smule\.com\/[^"]*\/frame\/box[^"]*)"/i,
        /(https?:\/\/(?:www\.)?smule\.com\/[^\s"'<>]*\/frame\/box[^\s"'<>]*)/i,
        /"(https?:\/\/(?:www\.)?smule\.com\/[^"]*\/embed[^"]*)"/i,
      ]);

    if (!iframeUrl) {
      console.error("[smule-resolve] no iframe url in page html", pageHtml.slice(0, 500));
      throw new Error("Could not locate performance data");
    }
    console.log("[smule-resolve] iframe url", iframeUrl);

    // Step 2 — fetch the embed page
    let frameHtml: string;
    try {
      frameHtml = await robustFetch(iframeUrl);
    } catch (e) {
      console.error("[smule-resolve] frame fetch failed", iframeUrl, e);
      throw new Error("Could not load the performance frame. Try again.");
    }
    console.log("[smule-resolve] frame fetched", "len", frameHtml.length);

    // Smule serves signed /redir URLs that decrypt+302 to the CDN. Prefer the
    // twitter:player:stream meta, but also raw-scan for any redir?e=1 URL —
    // that's what actually resolves the encrypted media_url on Smule's side.
    const streamUrl =
      pickMeta(frameHtml, ["twitter:player:stream"], "name") ||
      pickMeta(frameHtml, ["og:video:secure_url", "og:video:url", "og:video"], "property") ||
      scanForUrl(frameHtml, [
        /"(https?:\/\/(?:www\.)?smule\.com\/redir\?e=1&[^"']+)"/i,
        /(https?:\/\/(?:www\.)?smule\.com\/redir\?e=1&[^\s"'<>]+)/i,
        /"(https?:\/\/[^"']+\.(?:mp4|m4a|mp3|aac))(?:\?[^"']*)?"/i,
        /(https?:\/\/[^\s"'<>]+\.(?:mp4|m4a|mp3|aac)(?:\?[^\s"'<>]*)?)/i,
      ]);

    const contentType =
      pickMeta(frameHtml, ["twitter:player:stream:content_type"], "name") ||
      (streamUrl && /\.(m4a|mp3|aac)(?:\?|$)/i.test(streamUrl) ? "audio/mp4" : "video/mp4");

    if (!streamUrl) {
      // Diagnostic: log a section of the frame HTML near any 'redir' or
      // 'media_url' hit so we can see what Smule actually returned.
      const hint =
        frameHtml.match(/[\s\S]{0,120}(?:twitter:player:stream|redir\?e=1|media_url)[\s\S]{0,200}/i)?.[0] ||
        frameHtml.slice(0, 400);
      console.error("[smule-resolve] no stream url; frame hint:", hint);
      throw new Error("Could not prepare the file");
    }
    console.log("[smule-resolve] stream url resolved", streamUrl.slice(0, 120));

    const isVideo = /video\//i.test(contentType) || /\.mp4(?:\?|$)/i.test(streamUrl);
    return {
      title: title.replace(/\s*\|\s*Smule\s*$/i, "").trim(),
      thumbnail,
      iframeUrl,
      streamUrl,
      contentType,
      kind: isVideo ? ("video" as const) : ("audio" as const),
    };
  });
