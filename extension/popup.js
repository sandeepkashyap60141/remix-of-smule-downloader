function sanitize(name) {
  return (name || "smule")
    .replace(/\s*[|·-]\s*Smule.*$/i, "")
    .replace(/[\\/:*?"<>|]+/g, " ")
    .trim()
    .slice(0, 80) || "smule";
}

function row(url, filename, label) {
  const div = document.createElement("div");
  div.className = "row";
  const u = document.createElement("div");
  u.className = "url";
  u.textContent = url;
  u.title = url;
  const dl = document.createElement("button");
  dl.textContent = label;
  dl.onclick = () => {
    chrome.runtime.sendMessage({ type: "DOWNLOAD", url, filename });
  };
  const copy = document.createElement("button");
  copy.className = "ghost";
  copy.textContent = "Copy";
  copy.onclick = () => navigator.clipboard.writeText(url);
  div.append(u, dl, copy);
  return div;
}

async function main() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;
  chrome.runtime.sendMessage({ type: "GET_MEDIA", tabId: tab.id }, (res) => {
    const title = sanitize(res?.title || tab.title);
    document.getElementById("pageTitle").textContent = title;

    const audioList = document.getElementById("audioList");
    const videoList = document.getElementById("videoList");

    const audio = [...new Set(res?.audio || [])];
    const video = [...new Set(res?.video || [])];

    if (audio.length === 0) {
      audioList.innerHTML = '<div class="empty">No audio detected yet. Press play on the performance.</div>';
    } else {
      audio.forEach((u, i) => {
        const ext = (u.match(/\.(m4a|mp3|aac)/i) || [".mp3"])[0];
        const name = `${title}${audio.length > 1 ? ` (${i + 1})` : ""}${ext === ".mp3" ? ".mp3" : ".m4a"}`;
        audioList.appendChild(row(u, name, "MP3"));
      });
    }

    if (video.length === 0) {
      videoList.innerHTML = '<div class="empty">No video detected. If this is an audio-only performance, that\'s expected.</div>';
    } else {
      video.forEach((u, i) => {
        const ext = (u.match(/\.(mp4|webm)/i) || [".mp4"])[0];
        const name = `${title}${video.length > 1 ? ` (${i + 1})` : ""}${ext}`;
        videoList.appendChild(row(u, name, "MP4"));
      });
    }
  });
}

main();
