import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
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
  { icon: Globe, label: "Fetching Smule page", detail: "Contacting smule.com…" },
  { icon: Code2, label: "Reading embed metadata", detail: "Parsing og:video…" },
  { icon: Sparkles, label: "Resolving CDN stream", detail: "Grabbing twitter:player:stream…" },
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

  const startDownload = () => {
    if (!result || countdown > 0) return;
    setCountdown(3);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          const goUrl =
            `/go?to=${encodeURIComponent(result.streamUrl)}` +
            `&title=${encodeURIComponent(result.title)}` +
            `&kind=${result.kind}`;
          window.open(goUrl, "_blank", "noopener,noreferrer");
          return 0;
        }
        return c - 1;
      });
    }, 1000);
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
}: {
  onClose: () => void;
  step: number;
  result: Resolved | null;
  err: string;
  countdown: number;
  onDownload: () => void;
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

          {/* Result */}
          {done && result && !err && (
            <div className="animate-fade-in">
              <div className="flex flex-col gap-4 border-2 border-foreground bg-background p-4 sm:flex-row">
                <div className="relative shrink-0">
                  {result.thumbnail ? (
                    <img
                      src={result.thumbnail}
                      alt={result.title}
                      className="h-32 w-32 border-2 border-foreground object-cover"
                      width={128}
                      height={128}
                      loading="lazy"
                    />
                  ) : (
                    <div className="grid h-32 w-32 place-items-center border-2 border-foreground bg-secondary">
                      {result.kind === "video" ? <Video className="h-8 w-8" /> : <Music className="h-8 w-8" />}
                    </div>
                  )}
                  <span className="absolute -bottom-2 -right-2 inline-flex items-center gap-1 border-2 border-foreground bg-primary px-2 py-0.5 font-display text-[10px] uppercase tracking-wider text-primary-foreground">
                    {result.kind === "video" ? <Video className="h-3 w-3" /> : <Music className="h-3 w-3" />}
                    {result.kind === "video" ? "MP4" : "MP3"}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-lg uppercase leading-tight break-words">
                    {result.title}
                  </h3>
                  <p className="mt-1 text-xs text-foreground/60">
                    Source · <span className="font-mono">{result.contentType}</span>
                  </p>
                  <p className="mt-2 text-xs text-foreground/70">
                    File is served directly from Smule's CDN — original quality, nothing re-encoded.
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  onClick={onDownload}
                  disabled={countdown > 0}
                  className="inline-flex items-center gap-2 border-2 border-foreground bg-primary px-5 py-3 font-display text-xs uppercase tracking-wider text-primary-foreground shadow-[4px_4px_0_0_var(--foreground)] transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_var(--foreground)] disabled:opacity-70 disabled:hover:translate-y-0"
                >
                  {countdown > 0 ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      STARTING IN {countdown}…
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" />
                      DOWNLOAD {result.kind === "video" ? "MP4" : "MP3"}
                    </>
                  )}
                </button>
                <a
                  href={result.streamUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border-2 border-foreground bg-background px-4 py-3 font-display text-xs uppercase tracking-wider hover:bg-secondary"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  OPEN
                </a>
                <button
                  onClick={onClose}
                  className="ml-auto inline-flex items-center gap-2 border-2 border-foreground bg-background px-4 py-3 font-display text-xs uppercase tracking-wider hover:bg-secondary"
                >
                  DONE
                </button>
              </div>

              {countdown > 0 && (
                <p className="mt-3 text-xs text-foreground/60">
                  Preparing your file… opens in a new tab in {countdown} second{countdown === 1 ? "" : "s"}.
                </p>
              )}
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
