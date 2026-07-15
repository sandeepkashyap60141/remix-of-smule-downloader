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
  const [submitting, setSubmitting] = useState(false);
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
    if (submitting || open) return;
    if (!isSmuleUrl(url)) {
      setInlineErr("That's not a valid Smule URL. Try smule.com/recording/…");
      return;
    }

    // Show a brief loading state on the button before opening the modal —
    // feels more deliberate than an instant popup.
    setSubmitting(true);
    const currentUrl = url.trim();

    // Kick off the network request in parallel with the button-loading delay
    const fetchPromise = resolve({ data: { url: currentUrl } }) as Promise<Resolved>;
    const preDelay = new Promise<void>((r) => setTimeout(r, 2200));

    await preDelay;

    // Fully reset any previous run before opening
    setResult(null);
    setModalErr("");
    setStep(0);
    setCountdown(0);
    setOpen(true);
    setSubmitting(false);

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

    try {
      const [r] = await Promise.all([fetchPromise, stepPromise]);
      setResult(r);
      persist(
        [
          {
            id: crypto.randomUUID(),
            url: currentUrl,
            title: r.title,
            thumbnail: r.thumbnail,
            kind: r.kind,
            savedAt: Date.now(),
          },
          ...history.filter((h) => h.url !== currentUrl),
        ].slice(0, 20),
      );
    } catch (err) {
      // Ensure step animation is at least visible
      await stepPromise.catch(() => {});
      setModalErr(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  };

  const startDownload = (mode: "video" | "audio" = result?.kind ?? "audio") => {
    if (!result) return;
    const effectiveKind = result.kind === "audio" ? "audio" : mode;
    const ext = effectiveKind === "video" ? "mp4" : "m4a";
    const proxyUrl =
      `/api/public/download?to=${encodeURIComponent(result.streamUrl)}` +
      `&title=${encodeURIComponent(result.title)}` +
      `&kind=${effectiveKind}` +
      (result.kind === "video" && mode === "audio" ? "&audio=1" : "");
    const safeTitle = (result.title || "smule").replace(/[\\/:*?"<>|]+/g, " ").trim().slice(0, 120);
    const filename = `${safeTitle}.${ext}`;

    // Let the browser stream the download natively — avoids the "Resume"
    // stuck-state that comes from buffering into a Blob first.
    const a = document.createElement("a");
    a.href = proxyUrl;
    a.download = filename;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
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
<title>Opening your file… · Smule Downloader</title>
<meta name="robots" content="noindex,nofollow"/>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"/>
<style>
  :root{
    --cream:#f5ead0; --card:#faf1d9; --ink:#1c1712; --ink-2:#3a3128;
    --orange:#e56a2c; --lemon:#f4c948; --muted:rgba(28,23,18,.55);
  }
  *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
  html,body{margin:0;min-height:100%;background:var(--cream);color:var(--ink);
    font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
    -webkit-font-smoothing:antialiased;overflow-x:hidden}
  body{
    background:
      radial-gradient(1200px 600px at 90% -10%, rgba(244,201,72,.55), transparent 60%),
      radial-gradient(900px 500px at -10% 110%, rgba(229,106,44,.28), transparent 55%),
      var(--cream);
  }
  .wrap{min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:20px}
  .stack{width:100%;max-width:560px;display:grid;gap:16px}

  /* Top brand row */
  .brand{display:flex;align-items:center;gap:10px;justify-content:center}
  .brand .mark{width:36px;height:36px;background:var(--orange);border:2px solid var(--ink);
    box-shadow:3px 3px 0 0 var(--ink);display:grid;place-items:center}
  .brand .name{font-weight:900;letter-spacing:.28em;font-size:11px;text-transform:uppercase}

  /* Main card */
  .card{position:relative;background:var(--card);border:2px solid var(--ink);
    box-shadow:10px 10px 0 0 var(--ink);padding:28px 22px;text-align:center;overflow:hidden}
  .card::before{content:"";position:absolute;inset:0;pointer-events:none;
    background-image:
      linear-gradient(transparent 0 23px, rgba(28,23,18,.06) 24px),
      linear-gradient(90deg, transparent 0 23px, rgba(28,23,18,.06) 24px);
    background-size:24px 24px;mix-blend-mode:multiply;opacity:.35}
  .eyebrow{position:relative;font-size:10px;letter-spacing:.28em;text-transform:uppercase;color:var(--orange);font-weight:800;margin-bottom:8px}
  .head{position:relative;font-size:20px;line-height:1.1;font-weight:900;text-transform:uppercase;letter-spacing:.02em;margin:0 0 18px}

  /* Countdown ring */
  .ring-wrap{position:relative;width:168px;height:168px;margin:6px auto 14px}
  .ring{width:100%;height:100%;transform:rotate(-90deg)}
  .ring .track{stroke:rgba(28,23,18,.12);fill:none;stroke-width:10}
  .ring .prog{stroke:var(--orange);fill:none;stroke-width:10;stroke-linecap:square;
    stroke-dasharray:471;stroke-dashoffset:471;transition:stroke-dashoffset 1s linear}
  .ring-center{position:absolute;inset:14px;border:2px solid var(--ink);background:var(--ink);color:var(--card);
    display:grid;place-items:center;box-shadow:inset 0 0 0 4px var(--card), 4px 4px 0 0 var(--orange)}
  .num{font-size:64px;font-weight:900;line-height:1;font-variant-numeric:tabular-nums}
  .num small{display:block;font-size:9px;letter-spacing:.35em;margin-top:6px;color:var(--lemon);font-weight:800}

  /* File pill */
  .file{position:relative;display:grid;gap:6px;padding:14px;border:2px solid var(--ink);
    background:var(--cream);text-align:left;margin-top:6px}
  .file .kind{font-size:9px;letter-spacing:.3em;text-transform:uppercase;color:var(--orange);font-weight:800}
  .file .title{font-size:14px;font-weight:800;text-transform:uppercase;letter-spacing:.02em;
    word-break:break-word;line-height:1.25}

  /* Progress bar */
  .bar{position:relative;height:12px;border:2px solid var(--ink);margin:14px 0 4px;background:var(--cream);overflow:hidden}
  .fill{height:100%;width:0;background:
    repeating-linear-gradient(45deg, var(--orange) 0 8px, #d55a1f 8px 16px);
    transition:width 1s linear}
  .msg{position:relative;display:flex;align-items:center;justify-content:center;gap:8px;
    font-size:12px;color:var(--ink-2);margin-top:12px}
  .msg svg{width:14px;height:14px}

  /* Info tiles */
  .tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:14px}
  .tile{border:2px solid var(--ink);background:var(--cream);padding:10px 8px;text-align:center}
  .tile b{display:block;font-size:11px;letter-spacing:.15em;text-transform:uppercase}
  .tile span{display:block;font-size:9px;letter-spacing:.25em;text-transform:uppercase;color:var(--muted);margin-top:2px}

  /* Actions */
  .actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}
  .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;
    padding:12px 14px;border:2px solid var(--ink);font-weight:800;font-size:11px;
    letter-spacing:.22em;text-transform:uppercase;text-decoration:none;color:var(--ink);
    background:var(--cream);box-shadow:3px 3px 0 0 var(--ink);transition:transform .12s ease, box-shadow .12s ease}
  .btn.primary{background:var(--orange);color:var(--card)}
  .btn:hover{transform:translateY(-1px);box-shadow:5px 5px 0 0 var(--ink)}
  .btn:active{transform:translate(2px,2px);box-shadow:1px 1px 0 0 var(--ink)}

  .foot{position:relative;text-align:center;font-size:10px;letter-spacing:.25em;
    text-transform:uppercase;color:var(--muted);margin-top:4px}
  .foot a{color:var(--ink);text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:3px}

  /* Desktop tweaks */
  @media (min-width:640px){
    .card{padding:36px 32px}
    .head{font-size:24px}
    .ring-wrap{width:200px;height:200px}
    .num{font-size:80px}
    .file .title{font-size:16px}
  }
  @media (prefers-reduced-motion:reduce){
    .ring .prog,.fill{transition:none}
  }
</style></head>
<body>
  <div class="wrap"><div class="stack">
    <div class="brand">
      <span class="mark">
        <svg viewBox="0 0 32 32" width="20" height="20" fill="none">
          <rect x="11" y="4" width="10" height="12" rx="5" stroke="#faf1d9" stroke-width="2.5"/>
          <path d="M13 9 H19 M13 12 H19" stroke="#faf1d9" stroke-width="1.5" stroke-linecap="square"/>
          <path d="M16 16 V24" stroke="#faf1d9" stroke-width="3" stroke-linecap="square"/>
          <path d="M9 22 L16 29 L23 22" stroke="#faf1d9" stroke-width="3" stroke-linejoin="miter" stroke-linecap="square" fill="none"/>
        </svg>
      </span>
      <span class="name">Smule · Downloader</span>
    </div>

    <div class="card">
      <div class="eyebrow">Redirecting · Safe · Direct CDN</div>
      <h1 class="head">Opening your file</h1>

      <div class="ring-wrap" aria-live="polite">
        <svg class="ring" viewBox="0 0 168 168" aria-hidden="true">
          <circle class="track" cx="84" cy="84" r="75"/>
          <circle class="prog"  cx="84" cy="84" r="75" id="prog"/>
        </svg>
        <div class="ring-center">
          <div class="num"><span id="n">5</span><small>seconds</small></div>
        </div>
      </div>

      <div class="file">
        <span class="kind">${kindLabel}</span>
        <span class="title">${safeTitle}</span>
      </div>

      <div class="bar" aria-hidden="true"><div class="fill" id="fill"></div></div>
      <div class="msg">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>
        <span id="msg">Hang tight — we're routing you to Smule's own servers…</span>
      </div>

      <div class="tiles">
        <div class="tile"><b>Direct</b><span>Smule CDN</span></div>
        <div class="tile"><b>No re-host</b><span>Original bytes</span></div>
        <div class="tile"><b>Private</b><span>Zero logs</span></div>
      </div>

      <div class="actions">
        <a class="btn primary" id="goNow" href="#">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>
          Go now
        </a>
        <a class="btn" id="copy" href="#">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>
          <span id="copyLbl">Copy link</span>
        </a>
      </div>
    </div>

    <div class="foot">
      Not redirecting? <a id="fallback" href="#">Click here</a>
    </div>
  </div></div>
<script>
  (function(){
    var DEST=${destJson};
    var TOTAL=5;
    var n=TOTAL;
    var el=document.getElementById('n');
    var fill=document.getElementById('fill');
    var prog=document.getElementById('prog');
    var fb=document.getElementById('fallback');
    var goNow=document.getElementById('goNow');
    var copyBtn=document.getElementById('copy');
    var copyLbl=document.getElementById('copyLbl');
    var msg=document.getElementById('msg');
    fb.setAttribute('href',DEST);
    goNow.setAttribute('href',DEST);
    var C=2*Math.PI*75; // circumference
    prog.style.strokeDasharray=C;
    prog.style.strokeDashoffset=C;
    function tick(){
      n-=1;
      var done=(TOTAL-n)/TOTAL;
      fill.style.width=(done*100)+'%';
      prog.style.strokeDashoffset=(C*(1-done)).toFixed(2);
      if(n<=0){
        el.textContent='0';
        msg.textContent='Opening now — enjoy your file.';
        window.location.replace(DEST);
        return;
      }
      el.textContent=String(n);
    }
    // prime first frame
    prog.style.strokeDashoffset=C;
    var t=setInterval(tick,1000);
    copyBtn.addEventListener('click',function(e){
      e.preventDefault();
      try{
        navigator.clipboard.writeText(DEST).then(function(){
          copyLbl.textContent='Copied!';
          setTimeout(function(){copyLbl.textContent='Copy link';},1600);
        });
      }catch(_){}
    });
    goNow.addEventListener('click',function(){clearInterval(t);});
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
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 border-2 border-foreground bg-primary px-6 py-4 font-display text-xs uppercase tracking-wider text-primary-foreground shadow-[4px_4px_0_0_var(--foreground)] transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_var(--foreground)] disabled:cursor-not-allowed disabled:opacity-80 disabled:hover:translate-y-0 disabled:hover:shadow-[4px_4px_0_0_var(--foreground)]"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                PREPARING…
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                GET IT
              </>
            )}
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
        <div className="mt-8 w-full min-w-0 overflow-hidden">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h4 className="font-display text-sm uppercase tracking-wider">RECENT</h4>
            <button
              onClick={() => persist([])}
              className="shrink-0 font-display text-xs uppercase tracking-wider text-primary hover:underline"
            >
              CLEAR
            </button>
          </div>
          <ul className="grid gap-2">
            {history.slice(0, 5).map((h) => (
              <li
                key={h.id}
                className="grid w-full min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-2 border-foreground bg-card p-3"
              >
                {h.thumbnail ? (
                  <img src={h.thumbnail} alt="" className="h-10 w-10 shrink-0 border border-foreground object-cover" width={40} height={40} loading="lazy" />
                ) : (
                  <div className="grid h-10 w-10 shrink-0 place-items-center border border-foreground bg-secondary">
                    {h.kind === "video" ? <Video className="h-4 w-4" /> : <Music className="h-4 w-4" />}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{h.title}</p>
                  <p className="truncate text-xs text-foreground/60">{h.url}</p>
                </div>
                <button
                  onClick={() => { setUrl(h.url); }}
                  className="shrink-0 font-display text-xs uppercase tracking-wider text-primary hover:underline"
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
}: {
  onClose: () => void;
  step: number;
  result: Resolved | null;
  err: string;
  countdown: number;
  onDownload: (mode?: "video" | "audio") => void;
  onOpenNewTab: () => void;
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
          className="absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center border-2 border-foreground bg-background text-foreground shadow-[3px_3px_0_0_var(--foreground)] transition hover:-translate-y-0.5 hover:bg-primary hover:text-primary-foreground hover:shadow-[4px_4px_0_0_var(--foreground)] sm:h-11 sm:w-11"
        >
          <X className="h-5 w-5" />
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

              {/* Format grid — single CDN button for audio, dual for video */}
              <div className={`mt-4 grid gap-3 ${result.kind === "video" ? "sm:grid-cols-2" : ""}`}>
                <button
                  onClick={() => onDownload(result.kind)}
                  className="group flex items-center gap-3 border-2 border-foreground bg-primary p-4 text-left text-primary-foreground shadow-[4px_4px_0_0_var(--foreground)] transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_var(--foreground)]"
                >
                  <div className="grid h-11 w-11 shrink-0 place-items-center border-2 border-primary-foreground/50 bg-primary-foreground/10">
                    <Download className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-xs uppercase tracking-wider">
                      {result.kind === "video" ? "MP4 Video" : "Download Audio · CDN"}
                    </div>
                    <div className="text-[10px] uppercase tracking-widest opacity-80">
                      {result.kind === "video" ? "Original · fastest" : "Direct M4A · original quality"}
                    </div>
                  </div>
                </button>

                {result.kind === "video" && (
                  <button
                    onClick={() => onDownload("audio")}
                    className="group flex items-center gap-3 border-2 border-foreground bg-background p-4 text-left shadow-[4px_4px_0_0_var(--foreground)] transition hover:-translate-y-0.5 hover:bg-secondary hover:shadow-[6px_6px_0_0_var(--foreground)]"
                  >
                    <div className="grid h-11 w-11 shrink-0 place-items-center border-2 border-foreground bg-secondary">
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
              </div>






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
