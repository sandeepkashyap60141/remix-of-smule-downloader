// Client-side MP4 → MP3 conversion via ffmpeg.wasm (single-thread build).
// Lazy-loaded — only pulled in when the user actually asks for MP3.

let ffmpegPromise: Promise<any> | null = null;

async function getFFmpeg() {
  if (ffmpegPromise) return ffmpegPromise;
  ffmpegPromise = (async () => {
    const { FFmpeg } = await import("@ffmpeg/ffmpeg");
    const { toBlobURL } = await import("@ffmpeg/util");
    const ffmpeg = new FFmpeg();
    const base = "https://unpkg.com/@ffmpeg/core@0.12.10/dist/umd";
    await ffmpeg.load({
      coreURL: await toBlobURL(`${base}/ffmpeg-core.js`, "text/javascript"),
      wasmURL: await toBlobURL(`${base}/ffmpeg-core.wasm`, "application/wasm"),
    });
    return ffmpeg;
  })();
  return ffmpegPromise;
}

export async function convertToMp3(
  input: Blob,
  onProgress?: (ratio: number) => void,
): Promise<Blob> {
  const ffmpeg = await getFFmpeg();

  const progressHandler = ({ progress }: { progress: number }) => {
    if (onProgress) onProgress(Math.min(1, Math.max(0, progress)));
  };
  ffmpeg.on("progress", progressHandler);

  try {
    const inputName = "in.mp4";
    const outputName = "out.mp3";
    const buf = new Uint8Array(await input.arrayBuffer());
    await ffmpeg.writeFile(inputName, buf);
    // -vn drop video, high-quality VBR MP3
    await ffmpeg.exec([
      "-i", inputName,
      "-vn",
      "-c:a", "libmp3lame",
      "-q:a", "2",
      outputName,
    ]);
    const data = (await ffmpeg.readFile(outputName)) as Uint8Array;
    try { await ffmpeg.deleteFile(inputName); } catch {}
    try { await ffmpeg.deleteFile(outputName); } catch {}
    return new Blob([data.buffer as ArrayBuffer], { type: "audio/mpeg" });
  } finally {
    ffmpeg.off("progress", progressHandler);
  }
}
