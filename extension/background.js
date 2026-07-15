// Track media URLs + playlist items per tab
const tabMedia = new Map();
// tabId -> { audio: Set, video: Set, title: string, playlist: Map<url, {title, thumbnail}> }

const MEDIA_RE = /\.(m4a|mp3|mp4|m3u8|aac|webm)(\?|$)/i;
const AUDIO_RE = /\.(m4a|mp3|aac)(\?|$)/i;
const VIDEO_RE = /\.(mp4|webm)(\?|$)/i;

function ensure(tabId) {
  if (!tabMedia.has(tabId)) {
    tabMedia.set(tabId, {
      audio: new Set(),
      video: new Set(),
      title: "",
      playlist: new Map(),
      isPlaylist: false,
    });
  }
  return tabMedia.get(tabId);
}

function updateBadge(tabId) {
  const rec = tabMedia.get(tabId);
  if (!rec) {
    chrome.action.setBadgeText({ text: "", tabId }).catch(() => {});
    return;
  }
  let text = "";
  let color = "#E85D3F";
  if (rec.isPlaylist && rec.playlist.size) {
    text = String(rec.playlist.size);
    color = "#1a1a1a";
  } else {
    const n = rec.audio.size + rec.video.size;
    if (n) text = String(n);
  }
  chrome.action.setBadgeBackgroundColor({ color, tabId }).catch(() => {});
  chrome.action.setBadgeText({ text, tabId }).catch(() => {});
}

chrome.webRequest.onCompleted.addListener(
  (details) => {
    if (details.tabId < 0) return;
    const url = details.url;
    if (!MEDIA_RE.test(url)) return;
    const rec = ensure(details.tabId);
    if (AUDIO_RE.test(url)) rec.audio.add(url);
    else if (VIDEO_RE.test(url)) rec.video.add(url);
    else rec.video.add(url);
    updateBadge(details.tabId);
  },
  { urls: ["<all_urls>"] },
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
      isPlaylist: rec?.isPlaylist || false,
      playlist: rec ? [...rec.playlist.entries()].map(([url, meta]) => ({ url, ...meta })) : [],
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
  if (msg?.type === "PLAYLIST_ITEMS" && sender.tab) {
    const rec = ensure(sender.tab.id);
    rec.isPlaylist = true;
    (msg.items || []).forEach((it) => {
      if (it?.url) rec.playlist.set(it.url, { title: it.title || "", thumbnail: it.thumbnail || "" });
    });
    updateBadge(sender.tab.id);
  }
  if (msg?.type === "DOWNLOAD") {
    const { url, filename } = msg;
    chrome.downloads.download({ url, filename, saveAs: true }, (id) => {
      sendResponse({ ok: !!id, id });
    });
    return true;
  }
  if (msg?.type === "OPEN_TAB") {
    chrome.tabs.create({ url: msg.url, active: !!msg.active });
  }
});
