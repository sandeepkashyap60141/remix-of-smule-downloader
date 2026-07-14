// Client-side MP4 → MP3 conversion via ffmpeg.wasm (single-thread build).
// Lazy-loaded — only pulled in when the user actually asks for MP3.

export class Mp3ConvertError extends Error {
  code: "LOAD" | "TRANSCODE" | "EMPTY";
  constructor(code: "LOAD" | "TRANSCODE" | "EMPTY", message: string) {
    super(message);
    this.code = code;
    this.name = "Mp3ConvertError";
  }
}

let ffmpegPromise: Promise<any> | null = null;

const CORE_CDNS = [
  "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd",
  "https://unpkg.com/@ffmpeg/core@0.12.10/dist/umd",
  "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd",
];

async function fetchToBlobURL(url: string, mime: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = await res.arrayBuffer();
  return URL.createObjectURL(new Blob([buf], { type: mime }));
}

async function getFFmpeg() {
  if (ffmpegPromise) return ffmpegPromise;
  ffmpegPromise = (async () => {
    let mod: typeof import("@ffmpeg/ffmpeg");
    try {
      mod = await import("@ffmpeg/ffmpeg");
    } catch (e) {
      throw new Mp3ConvertError(
        "LOAD",
        "Couldn't load the MP3 converter module. Please refresh and try again.",
      );
    }
    const { FFmpeg } = mod;
    const ffmpeg = new FFmpeg();

    let lastErr: unknown = null;
    for (const base of CORE_CDNS) {
      try {
        const coreURL = await fetchToBlobURL(`${base}/ffmpeg-core.js`, "text/javascript");
        const wasmURL = await fetchToBlobURL(`${base}/ffmpeg-core.wasm`, "application/wasm");
        await ffmpeg.load({ coreURL, wasmURL });
        return ffmpeg;
      } catch (e) {
        lastErr = e;
      }
    }
    ffmpegPromise = null; // allow retry next time
    throw new Mp3ConvertError(
      "LOAD",
      "Couldn't reach the MP3 converter engine. Check your connection or an ad-blocker blocking cdn.jsdelivr.net / unpkg.com.",
    );
  })().catch((e) => {
    ffmpegPromise = null;
    throw e;
  });
  return ffmpegPromise;
}

/** Warm the converter up so the button knows if MP3 is even available. */
export async function ensureMp3Ready(): Promise<void> {
  await getFFmpeg();
}

export async function convertToMp3(
  input: Blob,
  onProgress?: (ratio: number) => void,
): Promise<Blob> {
  if (!input || !input.size) {
    throw new Mp3ConvertError("EMPTY", "The source file is empty — nothing to convert.");
  }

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
    let code: number | undefined;
    try {
      code = await ffmpeg.exec([
        "-i", inputName,
        "-vn",
        "-c:a", "libmp3lame",
        "-q:a", "2",
        outputName,
      ]);
    } catch (e) {
      throw new Mp3ConvertError(
        "TRANSCODE",
        "The MP3 converter couldn't read this file. Try downloading the original M4A instead.",
      );
    }
    if (code !== undefined && code !== 0) {
      throw new Mp3ConvertError(
        "TRANSCODE",
        "Conversion failed midway. Try the M4A download instead — it's the same audio without re-encoding.",
      );
    }
    let data: Uint8Array;
    try {
      data = (await ffmpeg.readFile(outputName)) as Uint8Array;
    } catch {
      throw new Mp3ConvertError("TRANSCODE", "Could not read the converted MP3. Please try again.");
    }
    try { await ffmpeg.deleteFile(inputName); } catch {}
    try { await ffmpeg.deleteFile(outputName); } catch {}
    if (!data || !data.byteLength) {
      throw new Mp3ConvertError("EMPTY", "Converter returned an empty file. Try again or use M4A.");
    }
    return new Blob([data.buffer as ArrayBuffer], { type: "audio/mpeg" });
  } finally {
    ffmpeg.off("progress", progressHandler);
  }
}
