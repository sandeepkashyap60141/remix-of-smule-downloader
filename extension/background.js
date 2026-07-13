// Track media URLs seen per tab
const tabMedia = new Map(); // tabId -> { audio: Set, video: Set, title: string }

const MEDIA_RE = /\.(m4a|mp3|mp4|m3u8|aac|webm)(\?|$)/i;
const AUDIO_RE = /\.(m4a|mp3|aac)(\?|$)/i;
const VIDEO_RE = /\.(mp4|webm)(\?|$)/i;

function ensure(tabId) {
  if (!tabMedia.has(tabId)) {
    tabMedia.set(tabId, { audio: new Set(), video: new Set(), title: "" });
  }
  return tabMedia.get(tabId);
}

function updateBadge(tabId) {
  const rec = tabMedia.get(tabId);
  const n = rec ? rec.audio.size + rec.video.size : 0;
  chrome.action.setBadgeBackgroundColor({ color: "#E85D3F", tabId }).catch(() => {});
  chrome.action.setBadgeText({ text: n ? String(n) : "", tabId }).catch(() => {});
}

chrome.webRequest.onCompleted.addListener(
  (details) => {
    if (details.tabId < 0) return;
    const url = details.url;
    if (!MEDIA_RE.test(url)) return;
    // Filter obvious noise (ads, tracking pixels are rare here but skip small)
    const rec = ensure(details.tabId);
    if (AUDIO_RE.test(url)) rec.audio.add(url);
    else if (VIDEO_RE.test(url)) rec.video.add(url);
    else rec.video.add(url);
    updateBadge(details.tabId);
  },
  { urls: ["<all_urls>"] }
);

chrome.tabs.onRemoved.addListener((tabId) => tabMedia.delete(tabId));
chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (info.status === "loading" && info.url) {
    tabMedia.delete(tabId);
    updateBadge(tabId);
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === "GET_MEDIA") {
    const tabId = msg.tabId;
    const rec = tabMedia.get(tabId);
    sendResponse({
      audio: rec ? [...rec.audio] : [],
      video: rec ? [...rec.video] : [],
      title: rec?.title || "",
    });
    return true;
  }
  if (msg?.type === "SET_TITLE" && sender.tab) {
    const rec = ensure(sender.tab.id);
    rec.title = msg.title || "";
  }
  if (msg?.type === "PAGE_MEDIA" && sender.tab) {
    const rec = ensure(sender.tab.id);
    (msg.audio || []).forEach((u) => rec.audio.add(u));
    (msg.video || []).forEach((u) => rec.video.add(u));
    updateBadge(sender.tab.id);
  }
  if (msg?.type === "DOWNLOAD") {
    const { url, filename } = msg;
    chrome.downloads.download({ url, filename, saveAs: true }, (id) => {
      sendResponse({ ok: !!id, id });
    });
    return true;
  }
});
