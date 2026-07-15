function sanitize(name) {
  return (name || "smule")
    .replace(/\s*[|·-]\s*Smule.*$/i, "")
    .replace(/[\\/:*?"<>|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100) || "smule";
}

const $ = (id) => document.getElementById(id);

function mediaRow(url, filename, label) {
  const row = document.createElement("div");
  row.className = "row";

  const u = document.createElement("div");
  u.className = "url";
  u.textContent = url;
  u.title = url;

  const dl = document.createElement("button");
  dl.textContent = label;
  dl.title = "Save file";
  dl.onclick = () => chrome.runtime.sendMessage({ type: "DOWNLOAD", url, filename });

  const copy = document.createElement("button");
  copy.className = "ghost";
  copy.textContent = "Copy";
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(url);
      const prev = copy.textContent;
      copy.textContent = "✓";
      setTimeout(() => (copy.textContent = prev), 1000);
    } catch {}
  };

  row.append(u, dl, copy);
  return row;
}

function emptyBox(html) {
  const d = document.createElement("div");
  d.className = "empty";
  d.innerHTML = html;
  return d;
}

function playlistRow(item) {
  const row = document.createElement("div");
  row.className = "pl-item";

  const thumb = document.createElement("div");
  thumb.className = "pl-thumb";
  if (item.thumbnail) {
    const img = document.createElement("img");
    img.src = item.thumbnail;
    img.alt = "";
    img.style.cssText = "width:100%;height:100%;object-fit:cover;";
    img.loading = "lazy";
    img.onerror = () => { thumb.innerHTML = "♪"; thumb.style.fontSize = "18px"; };
    thumb.appendChild(img);
  } else {
    thumb.textContent = "♪";
    thumb.style.fontSize = "18px";
  }

  const meta = document.createElement("div");
  meta.className = "pl-meta";
  const t = document.createElement("div");
  t.className = "pl-title";
  t.textContent = item.title || "Untitled performance";
  const u = document.createElement("div");
  u.className = "pl-url";
  u.textContent = item.url;
  u.title = item.url;
  meta.append(t, u);

  const open = document.createElement("button");
  open.textContent = "Grab";
  open.title = "Open performance and capture media";
  open.onclick = () => chrome.runtime.sendMessage({ type: "OPEN_TAB", url: item.url, active: true });

  row.append(thumb, meta, open);
  return row;
}

const state = {
  playlist: [],
  shown: 10,
  title: "smule",
};

function renderMedia(res) {
  const title = sanitize(res.title);
  const audio = [...new Set(res.audio || [])];
  const video = [...new Set(res.video || [])];

  $("pageTitle").textContent = title;

  // Status dots + counts
  const dA = $("dotAudio"), dV = $("dotVideo");
  const cA = $("cntAudio"), cV = $("cntVideo");
  dA.classList.toggle("on", audio.length > 0);
  dV.classList.toggle("on", video.length > 0);
  cA.textContent = audio.length;
  cV.textContent = video.length;
  cA.classList.toggle("hidden", audio.length === 0);
  cV.classList.toggle("hidden", video.length === 0);

  const audioList = $("audioList");
  const videoList = $("videoList");
  audioList.innerHTML = "";
  videoList.innerHTML = "";

  if (audio.length === 0) {
    audioList.appendChild(emptyBox("No audio detected yet.<br/><b>Press play</b> on the performance."));
  } else {
    audio.forEach((u, i) => {
      const ext = (u.match(/\.(m4a|mp3|aac)/i) || [".m4a"])[0].toLowerCase();
      const outExt = ext === ".mp3" ? "mp3" : "m4a";
      const suffix = audio.length > 1 ? ` (${i + 1})` : "";
      audioList.appendChild(mediaRow(u, `${title}${suffix}.${outExt}`, outExt.toUpperCase()));
    });
  }

  if (video.length === 0) {
    videoList.appendChild(emptyBox("No video detected.<br/>If this is <b>audio-only</b>, that's expected."));
  } else {
    video.forEach((u, i) => {
      const ext = (u.match(/\.(mp4|webm)/i) || [".mp4"])[0].toLowerCase().replace(".", "");
      const suffix = video.length > 1 ? ` (${i + 1})` : "";
      videoList.appendChild(mediaRow(u, `${title}${suffix}.${ext}`, ext.toUpperCase()));
    });
  }
}

function renderPlaylist() {
  const list = $("playlistList");
  list.innerHTML = "";
  const items = state.playlist;

  $("plCount").textContent = items.length;
  const badge = $("tabPlaylistBadge");
  if (items.length) {
    badge.textContent = items.length;
    badge.classList.remove("hidden");
  } else {
    badge.classList.add("hidden");
  }

  if (items.length === 0) {
    list.appendChild(emptyBox(
      "No playlist detected on this page.<br/>Open a Smule <b>/playlist/</b> URL to grab all performances.",
    ));
    $("loadMore").classList.add("hidden");
    return;
  }

  const visible = items.slice(0, state.shown);
  visible.forEach((it) => list.appendChild(playlistRow(it)));

  const more = $("loadMore");
  if (items.length > state.shown) {
    more.classList.remove("hidden");
    more.textContent = `Load more (${items.length - state.shown} remaining)`;
    more.disabled = false;
  } else {
    more.classList.add("hidden");
  }
}

function setupTabs(activeTab) {
  document.querySelectorAll(".tab").forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b === btn));
      const target = btn.dataset.tab;
      $("paneMedia").classList.toggle("active", target === "page");
      $("panePlaylist").classList.toggle("active", target === "playlist");
    };
  });
  if (activeTab === "playlist") {
    document.querySelector('.tab[data-tab="playlist"]').click();
  }
}

async function main() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  // Ask content script for a fresh scan
  try { chrome.tabs.sendMessage(tab.id, { type: "REQUEST_RESCAN" }); } catch {}

  const poll = () =>
    new Promise((resolve) => {
      chrome.runtime.sendMessage({ type: "GET_MEDIA", tabId: tab.id }, resolve);
    });

  const initial = await poll();
  state.title = sanitize(initial?.title || tab.title || "smule");
  state.playlist = initial?.playlist || [];

  renderMedia(initial || { audio: [], video: [], title: tab.title });
  renderPlaylist();

  setupTabs(initial?.isPlaylist ? "playlist" : "page");

  $("loadMore").onclick = () => {
    state.shown += 10;
    renderPlaylist();
    // ask content script to scroll for more
    try { chrome.tabs.sendMessage(tab.id, { type: "REQUEST_PLAYLIST_SCROLL" }); } catch {}
  };

  // Refresh every 1.2s while popup open to catch late media / playlist growth
  setInterval(async () => {
    const res = await poll();
    if (!res) return;
    renderMedia(res);
    if ((res.playlist || []).length !== state.playlist.length) {
      state.playlist = res.playlist || [];
      renderPlaylist();
    }
  }, 1200);
}

main();
