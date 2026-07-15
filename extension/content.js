// Scrape performance page JSON blobs + playlist page performance links.
(function () {
  const URL_RE = /https?:\/\/[^\s"'<>]+?\.(m4a|mp3|mp4|aac|webm|m3u8)(\?[^\s"'<>]*)?/gi;

  function scanForMedia(text, audio, video) {
    if (!text) return;
    const matches = text.match(URL_RE);
    if (!matches) return;
    for (const raw of matches) {
      const u = raw.replace(/\\u002F/g, "/").replace(/\\\//g, "/");
      if (/\.(m4a|mp3|aac)(\?|$)/i.test(u)) audio.add(u);
      else video.add(u);
    }
  }

  function collectMedia() {
    const audio = new Set();
    const video = new Set();
    document.querySelectorAll("script").forEach((s) => scanForMedia(s.textContent, audio, video));
    document.querySelectorAll("video,audio,source").forEach((el) => {
      const u = el.currentSrc || el.src;
      if (!u) return;
      if (/\.(m4a|mp3|aac)(\?|$)/i.test(u)) audio.add(u);
      else if (/^https?:/i.test(u)) video.add(u);
    });
    return { audio: [...audio], video: [...video] };
  }

  function sendTitle() {
    chrome.runtime.sendMessage({ type: "SET_TITLE", title: document.title || "smule" });
  }

  function sendMedia() {
    const { audio, video } = collectMedia();
    if (audio.length || video.length) {
      chrome.runtime.sendMessage({ type: "PAGE_MEDIA", audio, video });
    }
  }

  // ---------------- Playlist scraping ----------------
  const isPlaylist = /^\/playlist\//.test(location.pathname);

  function absolutize(href) {
    try { return new URL(href, location.origin).toString(); } catch { return ""; }
  }

  function isPerfHref(href) {
    if (!href) return false;
    // Smule performance URLs look like /{user}/{songid}_{recid} or /recording/...
    // Exclude nav/profile/other paths.
    if (/^\/(playlist|about|help|store|search|explore|songs|artists|topics|charts|inbox|settings|login|signup|download)/i.test(href)) return false;
    if (/^\/[^\/]+\/[^\/]+_[0-9]+/.test(href)) return true;      // /user/song_recid
    if (/^\/recording\//.test(href)) return true;
    if (/\/ensembles?\//.test(href)) return true;
    return false;
  }

  function scrapePlaylistItems() {
    const items = new Map(); // url -> {title, thumbnail}
    document.querySelectorAll('a[href]').forEach((a) => {
      const href = a.getAttribute('href') || '';
      if (!isPerfHref(href)) return;
      const url = absolutize(href).split('#')[0].split('?')[0];
      if (!url || !/^https?:\/\/(www\.)?smule\.com\//.test(url)) return;
      if (items.has(url)) return;
      // find title
      let title = (a.getAttribute('title') || a.getAttribute('aria-label') || a.textContent || '').trim();
      // find thumbnail — look for img inside or nearby
      let thumbnail = '';
      const img = a.querySelector('img') || a.closest('li,article,div')?.querySelector('img');
      if (img) thumbnail = img.getAttribute('src') || img.getAttribute('data-src') || '';
      if (!title) {
        // Fallback: derive from URL
        const parts = url.split('/').filter(Boolean);
        title = parts.slice(-2).join(' · ');
      }
      title = title.replace(/\s+/g, ' ').trim().slice(0, 140);
      items.set(url, { title, thumbnail });
    });
    return [...items.entries()].map(([url, meta]) => ({ url, ...meta }));
  }

  function sendPlaylist() {
    if (!isPlaylist) return;
    const items = scrapePlaylistItems();
    if (items.length) {
      chrome.runtime.sendMessage({ type: "PLAYLIST_ITEMS", items });
    }
  }

  // Auto-scroll playlist page to trigger lazy loading of more items
  let autoScrolling = false;
  async function autoScrollPlaylist() {
    if (!isPlaylist || autoScrolling) return;
    autoScrolling = true;
    let lastCount = -1;
    let stableRounds = 0;
    for (let i = 0; i < 40 && stableRounds < 3; i++) {
      window.scrollTo(0, document.body.scrollHeight);
      await new Promise((r) => setTimeout(r, 700));
      const items = scrapePlaylistItems();
      sendPlaylist();
      if (items.length === lastCount) stableRounds++;
      else { stableRounds = 0; lastCount = items.length; }
    }
    autoScrolling = false;
  }

  // Initial
  sendTitle();
  sendMedia();
  sendPlaylist();

  // Watch DOM for late-loaded media / playlist items
  const mo = new MutationObserver(() => {
    sendMedia();
    sendPlaylist();
  });
  mo.observe(document.documentElement, {
    childList: true, subtree: true, attributes: true, attributeFilter: ["src", "href"],
  });

  // Kick off playlist auto-scroll after a short delay
  if (isPlaylist) setTimeout(autoScrollPlaylist, 1200);

  // Listen for popup requests
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg?.type === "REQUEST_PLAYLIST_SCROLL") autoScrollPlaylist();
    if (msg?.type === "REQUEST_RESCAN") { sendMedia(); sendPlaylist(); }
  });
})();
