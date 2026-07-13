// Scrape any pre-rendered JSON on the page for Smule CDN media URLs.
(function () {
  const URL_RE = /https?:\/\/[^\s"'<>]+?\.(m4a|mp3|mp4|aac|webm|m3u8)(\?[^\s"'<>]*)?/gi;
  const audio = new Set();
  const video = new Set();

  function scan(text) {
    if (!text) return;
    const matches = text.match(URL_RE);
    if (!matches) return;
    for (const raw of matches) {
      const u = raw.replace(/\\u002F/g, "/").replace(/\\\//g, "/");
      if (/\.(m4a|mp3|aac)(\?|$)/i.test(u)) audio.add(u);
      else video.add(u);
    }
  }

  // Scan inline scripts + JSON blobs
  document.querySelectorAll("script").forEach((s) => scan(s.textContent));

  // Scan <video>/<audio> elements
  document.querySelectorAll("video,audio,source").forEach((el) => {
    if (el.src) scan(el.src);
    if (el.currentSrc) scan(el.currentSrc);
  });

  const title = document.title || "smule";
  chrome.runtime.sendMessage({ type: "SET_TITLE", title });
  if (audio.size || video.size) {
    chrome.runtime.sendMessage({
      type: "PAGE_MEDIA",
      audio: [...audio],
      video: [...video],
    });
  }

  // Watch for dynamically added <video> src
  const mo = new MutationObserver(() => {
    const a = new Set(), v = new Set();
    document.querySelectorAll("video,audio,source").forEach((el) => {
      const u = el.currentSrc || el.src;
      if (!u) return;
      if (/\.(m4a|mp3|aac)(\?|$)/i.test(u)) a.add(u);
      else if (/^https?:/i.test(u)) v.add(u);
    });
    if (a.size || v.size) {
      chrome.runtime.sendMessage({
        type: "PAGE_MEDIA",
        audio: [...a],
        video: [...v],
      });
    }
  });
  mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] });
})();
