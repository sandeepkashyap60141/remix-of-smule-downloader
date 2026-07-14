import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Link2,
  Loader2,
  Music,
  Video,
  Download,
  Info,
  X,
  ExternalLink,
  AlertTriangle,
  Check,
  Globe,
  Code2,
  Sparkles,
} from "lucide-react";
import { resolveSmule } from "@/lib/smule-resolve.functions";


type Resolved = {
  title: string;
  thumbnail: string;
  iframeUrl: string;
  streamUrl: string;
  contentType: string;
  kind: "audio" | "video";
};

type Item = {
  id: string;
  url: string;
  title: string;
  thumbnail: string;
  kind: "audio" | "video";
  savedAt: number;
};

const isSmuleUrl = (u: string) =>
  /^https?:\/\/(www\.)?smule\.com\/.+/i.test(u.trim());

const STEPS = [
  { icon: Globe, label: "Connecting to Smule", detail: "Loading performance page…" },
  { icon: Code2, label: "Reading performance details", detail: "Getting title and artwork…" },
  { icon: Sparkles, label: "Preparing your file", detail: "Almost ready…" },
] as const;

const STEP_MS = 2500;

export function Downloader({ compact = false }: { compact?: boolean }) {
  const resolve = useServerFn(resolveSmule);
  const [url, setUrl] = useState("");
  const [inlineErr, setInlineErr] = useState("");
  const [history, setHistory] = useState<Item[]>([]);
  const [notice, setNotice] = useState(true);

  // Modal state
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0); // 0..3 (3 = all done)
  const [modalErr, setModalErr] = useState("");
  const [result, setResult] = useState<Resolved | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [converting, setConverting] = useState(false);
  const [convertProgress, setConvertProgress] = useState(0);
  const [mp3Err, setMp3Err] = useState("");
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);


  useEffect(() => {
    try {
      const raw = localStorage.getItem("smulegrab.history");
      if (raw) setHistory(JSON.parse(raw));
    } catch {}
  }, []);

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);

  // Lock scroll while modal open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  const persist = (next: Item[]) => {
    setHistory(next);
    try { localStorage.setItem("smulegrab.history", JSON.stringify(next)); } catch {}
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInlineErr("");
    if (!isSmuleUrl(url)) {
      setInlineErr("That's not a valid Smule URL. Try smule.com/recording/…");
      return;
    }

    // Open modal + reset
    setOpen(true);
    setStep(0);
    setResult(null);
    setModalErr("");
    setCountdown(0);

    // Advance steps on a timer regardless of fetch speed (nice UX)
    const stepPromise = new Promise<void>((res) => {
      let i = 0;
      const id = setInterval(() => {
        i += 1;
        setStep(i);
        if (i >= STEPS.length) {
          clearInterval(id);
          res();
        }
      }, STEP_MS);
    });

    const fetchPromise = resolve({ data: { url: url.trim() } }) as Promise<Resolved>;

    try {
      const [r] = await Promise.all([fetchPromise, stepPromise]);
      setResult(r);
      persist(
        [
          {
            id: crypto.randomUUID(),
            url: url.trim(),
            title: r.title,
            thumbnail: r.thumbnail,
            kind: r.kind,
            savedAt: Date.now(),
          },
          ...history.filter((h) => h.url !== url.trim()),
        ].slice(0, 20),
      );
    } catch (err) {
      // Ensure step animation is at least visible
      await stepPromise.catch(() => {});
      setModalErr(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  };

  const startDownload = async (mode: "video" | "audio" | "mp3" = result?.kind ?? "audio") => {
    if (!result) return;
    const wantsMp3 = mode === "mp3";
    const effectiveKind = wantsMp3 ? "audio" : (result.kind === "audio" ? "audio" : mode);
    const ext = wantsMp3 ? "mp3" : (effectiveKind === "video" ? "mp4" : "m4a");
    const proxyUrl =
      `/api/public/download?to=${encodeURIComponent(result.streamUrl)}` +
      `&title=${encodeURIComponent(result.title)}` +
      `&kind=${effectiveKind}` +
      (result.kind === "video" && (mode === "audio" || wantsMp3) ? "&audio=1" : "");
    const safeTitle = (result.title || "smule").replace(/[\\/:*?"<>|]+/g, " ").trim().slice(0, 120);
    const filename = `${safeTitle}.${ext}`;

    // For plain audio/video → let the browser stream the download natively.
    // This avoids the "download stuck at Resume" issue that comes from
    // loading the whole blob into memory before saving.
    if (!wantsMp3) {
      const a = document.createElement("a");
      a.href = proxyUrl;
      a.download = filename;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }

    // MP3 path — we need the bytes in-memory to transcode with ffmpeg.wasm.
    // Pre-warm the converter FIRST so we don't spend time downloading if
    // ffmpeg can't even load (CDN blocked, offline, etc).
    setMp3Err("");
    let convertToMp3: (b: Blob, cb?: (p: number) => void) => Promise<Blob>;
    let ensureMp3Ready: () => Promise<void>;
    try {
      const mod = await import("@/lib/mp3-convert");
      convertToMp3 = mod.convertToMp3;
      ensureMp3Ready = mod.ensureMp3Ready;
    } catch {
      setMp3Err("Couldn't load the MP3 converter. Please refresh and try again.");
      return;
    }

    setConverting(true);
    setConvertProgress(0);
    try {
      await ensureMp3Ready();
    } catch (e) {
      setConverting(false);
      setConvertProgress(0);
      const msg = e instanceof Error ? e.message : "The MP3 converter isn't available right now.";
      setMp3Err(msg);
      toast.error("MP3 converter unavailable", {
        description: "Try the M4A download — it's the same audio, no conversion needed.",
      });
      return;
    }

    try {
      const res = await fetch(proxyUrl);
      if (!res.ok) throw new Error(`Couldn't fetch the source file (HTTP ${res.status}).`);
      const blob = await res.blob();
      if (!blob.size) throw new Error("The source file came back empty.");
      const mp3 = await convertToMp3(blob, (p) => setConvertProgress(p));
      const blobUrl = URL.createObjectURL(mp3);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
      toast.success("MP3 ready", { description: filename });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "MP3 conversion failed.";
      setMp3Err(msg);
      toast.error("MP3 conversion failed", { description: msg });
    } finally {
      setConverting(false);
      setConvertProgress(0);
    }

  };


  const openInNewTab = () => {
    if (!result) return;
    const destinationAbs = result.streamUrl;
    const title = result.title || "Smule download";
    const kindLabel = result.kind === "video" ? "MP4 · VIDEO" : "M4A · AUDIO";

    const win = window.open("about:blank", "_blank");
    if (!win) {
      setModalErr("Popup blocked. Please allow popups for this site and try again.");
      return;
    }

    const safeTitle = title.replace(/[<>&"']/g, (c) =>
      ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&#39;" }[c]!),
    );
    const destJson = JSON.stringify(destinationAbs);

    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"/>
<title>Opening your file…</title>
<meta name="robots" content="noindex,nofollow"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>
  *{box-sizing:border-box}
  html,body{margin:0;height:100%;background:#f2e8d0;color:#1c1712;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
  .wrap{min-height:100%;display:flex;align-items:center;justify-content:center;padding:24px}
  .card{width:100%;max-width:460px;background:#faf1d9;border:2px solid #1c1712;box-shadow:10px 10px 0 0 #1c1712;padding:28px;text-align:center}
  .logo{display:inline-flex;align-items:center;gap:10px;font-weight:800;letter-spacing:.25em;font-size:11px;text-transform:uppercase;color:#1c1712;margin-bottom:18px}
  .badge{width:34px;height:34px;background:#e56a2c;border:2px solid #1c1712;box-shadow:3px 3px 0 0 #1c1712;display:inline-grid;place-items:center}
  .count{width:110px;height:110px;margin:8px auto 14px;border:2px solid #1c1712;background:#e56a2c;color:#faf1d9;display:grid;place-items:center;font-size:44px;font-weight:900;box-shadow:6px 6px 0 0 #1c1712;position:relative}
  .spin{position:absolute;inset:-14px;border:3px solid transparent;border-top-color:#1c1712;border-right-color:#1c1712;border-radius:50%;animation:sp 1s linear infinite}
  @keyframes sp{to{transform:rotate(360deg)}}
  .title{font-size:16px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;margin:6px 0 4px;word-break:break-word}
  .kind{font-size:10px;letter-spacing:.25em;text-transform:uppercase;color:#e56a2c;margin-bottom:14px}
  .msg{font-size:13px;color:#3a3128}
  .bar{height:10px;border:2px solid #1c1712;margin:16px 0 10px;background:#f2e8d0;overflow:hidden}
  .fill{height:100%;width:0;background:#e56a2c;transition:width 1s linear}
  .icon{display:inline-block;width:16px;height:16px;vertical-align:-3px;margin-right:6px}
  a.fallback{display:inline-block;margin-top:14px;color:#1c1712;font-size:12px;text-decoration:underline;word-break:break-all}
</style></head>
<body>
  <div class="wrap"><div class="card">
    <div class="logo">
      <span class="badge">
        <svg viewBox="0 0 32 32" width="20" height="20" fill="none">
          <rect x="11" y="4" width="10" height="12" rx="5" stroke="#faf1d9" stroke-width="2.5"/>
          <path d="M13 9 H19 M13 12 H19" stroke="#faf1d9" stroke-width="1.5" stroke-linecap="square"/>
          <path d="M16 16 V24" stroke="#faf1d9" stroke-width="3" stroke-linecap="square"/>
          <path d="M9 22 L16 29 L23 22" stroke="#faf1d9" stroke-width="3" stroke-linejoin="miter" stroke-linecap="square" fill="none"/>
        </svg>
      </span>
      Smule Downloader
    </div>
    <div class="count"><div class="spin"></div><span id="n">5</span></div>
    <div class="title">${safeTitle}</div>
    <div class="kind">${kindLabel}</div>
    <div class="bar"><div class="fill" id="fill"></div></div>
    <div class="msg">
      <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
      Opening your file in a new tab…
    </div>
    <a class="fallback" id="fallback" href="#">Click here if it doesn't open automatically</a>
  </div></div>
<script>
  (function(){
    var DEST=${destJson};
    var n=5;var el=document.getElementById('n');var fill=document.getElementById('fill');
    var fb=document.getElementById('fallback');fb.setAttribute('href',DEST);
    fill.style.width='0%';
    var t=setInterval(function(){
      n-=1;
      if(n<=0){clearInterval(t);el.textContent='0';fill.style.width='100%';window.location.replace(DEST);return;}
      el.textContent=String(n);
      fill.style.width=((5-n)/5*100)+'%';
    },1000);
  })();
</script></body></html>`;

    try {
      win.document.open();
      win.document.write(html);
      win.document.close();
    } catch {
      win.location.href = destinationAbs;
    }
  };



  const closeModal = () => {
    setOpen(false);
    setStep(0);
    setResult(null);
    setModalErr("");
    setCountdown(0);
    if (timerRef.current) clearInterval(timerRef.current);
  };

  return (
    <div className={compact ? "" : "mx-auto max-w-3xl"}>
      <div className="border-2 border-foreground bg-card p-6 shadow-[8px_8px_0_0_var(--foreground)] md:p-8">
        {notice && (
          <div className="mb-5 flex items-start gap-3 border-2 border-foreground bg-secondary p-4 text-sm text-foreground">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="flex-1">
              We resolve the direct media link Smule already serves via its own CDN — nothing is re-hosted or transcoded.
            </p>
            <button onClick={() => setNotice(false)} aria-label="Dismiss">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <form onSubmit={submit} className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Link2 className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/60" />
            <input
              type="url"
              placeholder="PASTE SMULE LINK →"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (inlineErr) setInlineErr("");
              }}
              className="w-full border-2 border-foreground bg-background pl-11 pr-4 py-4 font-sans text-sm outline-none placeholder:text-foreground/50 focus:bg-secondary"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 border-2 border-foreground bg-primary px-6 py-4 font-display text-xs uppercase tracking-wider text-primary-foreground shadow-[4px_4px_0_0_var(--foreground)] transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_var(--foreground)]"
          >
            <Download className="h-4 w-4" />
            GET IT
          </button>
        </form>

        {inlineErr && (
          <p className="mt-3 flex items-start gap-2 text-sm font-bold text-primary">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            {inlineErr.toUpperCase()}
          </p>
        )}
      </div>

      {history.length > 0 && !compact && (
        <div className="mt-8">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="font-display text-sm uppercase tracking-wider">RECENT</h4>
            <button
              onClick={() => persist([])}
              className="font-display text-xs uppercase tracking-wider text-primary hover:underline"
            >
              CLEAR
            </button>
          </div>
          <ul className="grid gap-2">
            {history.slice(0, 5).map((h) => (
              <li key={h.id} className="flex items-center gap-3 border-2 border-foreground bg-card p-3">
                {h.thumbnail ? (
                  <img src={h.thumbnail} alt="" className="h-10 w-10 border border-foreground object-cover" width={40} height={40} loading="lazy" />
                ) : (
                  <div className="grid h-10 w-10 place-items-center border border-foreground bg-secondary">
                    {h.kind === "video" ? <Video className="h-4 w-4" /> : <Music className="h-4 w-4" />}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-bold">{h.title}</p>
                  <p className="truncate text-xs text-foreground/60">{h.url}</p>
                </div>
                <button
                  onClick={() => { setUrl(h.url); }}
                  className="font-display text-xs uppercase tracking-wider text-primary hover:underline"
                >
                  Reuse
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {open && (
        <DownloaderModal
          onClose={closeModal}
          step={step}
          result={result}
          err={modalErr}
          countdown={countdown}
          onDownload={startDownload}
          onOpenNewTab={openInNewTab}
          converting={converting}
          convertProgress={convertProgress}
          mp3Err={mp3Err}
          onDismissMp3Err={() => setMp3Err("")}

        />
      )}


    </div>
  );
}

/* ---------------- Modal ---------------- */

function DownloaderModal({
  onClose,
  step,
  result,
  err,
  countdown,
  onDownload,
  onOpenNewTab,
  converting,
  convertProgress,
  mp3Err,
  onDismissMp3Err,
}: {
  onClose: () => void;
  step: number;
  result: Resolved | null;
  err: string;
  countdown: number;
  onDownload: (mode?: "video" | "audio" | "mp3") => void;
  onOpenNewTab: () => void;
  converting: boolean;
  convertProgress: number;
  mp3Err: string;
  onDismissMp3Err: () => void;
}) {
  const done = step >= STEPS.length;




  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-foreground/60 p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg border-2 border-foreground bg-card shadow-[10px_10px_0_0_var(--foreground)] animate-scale-in"
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 grid h-8 w-8 place-items-center border-2 border-foreground bg-background hover:bg-primary hover:text-primary-foreground"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="border-b-2 border-foreground bg-primary px-5 py-4 pr-14 text-primary-foreground">
          <div className="font-display text-[10px] uppercase tracking-[0.25em] opacity-80">
            Smule · Downloader
          </div>
          <div className="mt-1 font-display text-lg uppercase">
            {err ? "Something went wrong" : done && result ? "Ready to download" : "Processing your link"}
          </div>
        </div>

        {/* Body */}
        <div className="p-5">
          {/* Steps */}
          {(!done || err) && (
            <ul className="space-y-3">
              {STEPS.map((s, i) => {
                const isActive = i === step && !err;
                const isDone = i < step && !err;
                const isErr = err && i === step;
                const Icon = s.icon;
                return (
                  <li
                    key={s.label}
                    className={`flex items-start gap-3 border-2 border-foreground p-3 transition ${
                      isActive ? "bg-secondary" : isDone ? "bg-background" : "bg-background opacity-50"
                    }`}
                  >
                    <div
                      className={`grid h-8 w-8 shrink-0 place-items-center border-2 border-foreground ${
                        isDone
                          ? "bg-primary text-primary-foreground"
                          : isActive
                          ? "bg-foreground text-background"
                          : isErr
                          ? "bg-primary text-primary-foreground"
                          : "bg-background text-foreground"
                      }`}
                    >
                      {isDone ? (
                        <Check className="h-4 w-4" />
                      ) : isActive ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : isErr ? (
                        <AlertTriangle className="h-4 w-4" />
                      ) : (
                        <Icon className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-xs uppercase tracking-wider">
                        Step {i + 1} · {s.label}
                      </div>
                      <div className="mt-0.5 text-xs text-foreground/70">
                        {isActive ? <TypingLine text={s.detail} /> : isDone ? "Done" : isErr ? err : "Waiting…"}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Ready — redesigned responsive result card */}
          {done && result && !err && (
            <div className="mt-4 animate-fade-in">
              {/* Success banner */}
              <div className="mb-4 flex items-center gap-2 border-2 border-foreground bg-primary px-3 py-2 text-primary-foreground">
                <Check className="h-4 w-4 shrink-0" />
                <span className="font-display text-[11px] uppercase tracking-[0.2em]">
                  File ready · pick a format
                </span>
              </div>

              {/* Preview row — image + meta */}
              <div className="border-2 border-foreground bg-background p-3 sm:p-4">
                <div className="grid grid-cols-[80px_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[128px_minmax(0,1fr)] sm:gap-4">
                  {result.thumbnail ? (
                    <img
                      src={result.thumbnail}
                      alt=""
                      className="h-20 w-20 shrink-0 border-2 border-foreground object-cover sm:h-32 sm:w-32"
                      
                      loading="lazy"
                    />
                  ) : (
                    <div className="grid h-20 w-20 shrink-0 place-items-center border-2 border-foreground bg-secondary sm:h-32 sm:w-32" >
                      {result.kind === "video" ? <Video className="h-8 w-8" /> : <Music className="h-8 w-8" />}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-display text-[9px] uppercase tracking-[0.25em] text-foreground/60">
                      Your file
                    </p>
                    <p className="mt-1 line-clamp-2 break-words font-display text-sm uppercase leading-snug sm:text-base">
                      {result.title}
                    </p>
                    <div className="mt-2 inline-flex items-center gap-1.5 border-2 border-foreground bg-secondary px-2 py-1 font-display text-[9px] uppercase tracking-[0.2em]">
                      {result.kind === "video" ? <Video className="h-3 w-3" /> : <Music className="h-3 w-3" />}
                      {result.kind === "video" ? "MP4 · Video + audio" : "M4A · Audio"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Format grid */}
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <button
                  onClick={() => onDownload(result.kind)}
                  disabled={converting}
                  className="group flex items-center gap-3 border-2 border-foreground bg-primary p-3 text-left text-primary-foreground shadow-[4px_4px_0_0_var(--foreground)] transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_var(--foreground)] disabled:opacity-50 disabled:hover:translate-y-0"
                >
                  <div className="grid h-10 w-10 shrink-0 place-items-center border-2 border-primary-foreground/50 bg-primary-foreground/10">
                    <Download className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-xs uppercase tracking-wider">
                      {result.kind === "video" ? "MP4 Video" : "M4A Audio"}
                    </div>
                    <div className="text-[10px] uppercase tracking-widest opacity-80">
                      Original · fastest
                    </div>
                  </div>
                </button>

                {result.kind === "video" && (
                  <button
                    onClick={() => onDownload("audio")}
                    disabled={converting}
                    className="group flex items-center gap-3 border-2 border-foreground bg-background p-3 text-left shadow-[4px_4px_0_0_var(--foreground)] transition hover:-translate-y-0.5 hover:bg-secondary hover:shadow-[6px_6px_0_0_var(--foreground)] disabled:opacity-50 disabled:hover:translate-y-0"
                  >
                    <div className="grid h-10 w-10 shrink-0 place-items-center border-2 border-foreground bg-secondary">
                      <Music className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-xs uppercase tracking-wider">M4A Audio</div>
                      <div className="text-[10px] uppercase tracking-widest text-foreground/60">
                        Audio only · fastest
                      </div>
                    </div>
                  </button>
                )}

                <button
                  onClick={() => onDownload("mp3")}
                  disabled={converting}
                  className={`group flex items-center gap-3 border-2 border-foreground bg-foreground p-3 text-left text-background shadow-[4px_4px_0_0_var(--foreground)] transition hover:-translate-y-0.5 hover:bg-primary hover:text-primary-foreground hover:shadow-[6px_6px_0_0_var(--foreground)] disabled:opacity-50 disabled:hover:translate-y-0 ${result.kind === "audio" ? "sm:col-span-1" : "sm:col-span-2"}`}
                >
                  <div className="grid h-10 w-10 shrink-0 place-items-center border-2 border-background/50 bg-background/10">
                    {converting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Music className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-xs uppercase tracking-wider">
                      {converting ? `Converting ${Math.round(convertProgress * 100)}%` : "MP3 Audio"}
                    </div>
                    <div className="text-[10px] uppercase tracking-widest opacity-70">
                      Universal · in-browser convert
                    </div>
                  </div>
                </button>
              </div>

              {converting && (
                <div className="mt-3">
                  <div className="h-2 w-full border-2 border-foreground bg-background">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{ width: `${Math.round(convertProgress * 100)}%` }}
                    />
                  </div>
                  <p className="mt-2 font-display text-[10px] uppercase tracking-[0.2em] text-foreground/60">
                    Converting in your browser · nothing uploaded
                  </p>
                </div>
              )}

              {mp3Err && !converting && (
                <div className="mt-3 flex items-start gap-3 border-2 border-foreground bg-secondary p-3">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-[10px] uppercase tracking-[0.2em] text-primary">
                      MP3 conversion issue
                    </p>
                    <p className="mt-1 text-xs text-foreground/80">{mp3Err}</p>
                    <p className="mt-1 text-[11px] text-foreground/60">
                      Tip: use <strong>M4A Audio</strong> above — it's the same audio track, no conversion needed.
                    </p>
                  </div>
                  <button
                    onClick={onDismissMp3Err}
                    aria-label="Dismiss"
                    className="grid h-6 w-6 shrink-0 place-items-center border-2 border-foreground bg-background hover:bg-primary hover:text-primary-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}




              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t-2 border-dashed border-foreground/30 pt-3">
                <button
                  onClick={onOpenNewTab}
                  className="inline-flex items-center gap-1.5 font-display text-[10px] uppercase tracking-[0.2em] text-foreground/70 underline underline-offset-4 hover:text-primary"
                >
                  <ExternalLink className="h-3 w-3" />
                  Open direct CDN link
                </button>
                <span className="font-display text-[10px] uppercase tracking-[0.2em] text-foreground/60">
                  Direct from Smule · no re-host
                </span>
              </div>
            </div>
          )}





          {err && !result && (
            <button
              onClick={onClose}
              className="mt-4 w-full border-2 border-foreground bg-foreground px-4 py-3 font-display text-xs uppercase tracking-wider text-background hover:bg-primary hover:text-primary-foreground"
            >
              Close and try again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* Typing dots animation for the active step's detail line */
function TypingLine({ text }: { text: string }) {
  const [dots, setDots] = useState("");
  useEffect(() => {
    const id = setInterval(() => {
      setDots((d) => (d.length >= 3 ? "" : d + "."));
    }, 250);
    return () => clearInterval(id);
  }, []);
  const base = text.replace(/…$/, "");
  return (
    <span className="font-mono">
      {base}
      <span className="text-primary">{dots || "."}</span>
    </span>
  );
}
