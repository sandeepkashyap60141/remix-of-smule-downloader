import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link2, Loader2, Music, Video, Download, Info, X, ExternalLink, AlertTriangle } from "lucide-react";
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

const isSmuleUrl = (u: string) => /^https?:\/\/(www\.)?smule\.com\/.+/i.test(u.trim());

export function Downloader({ compact = false }: { compact?: boolean }) {
  const resolve = useServerFn(resolveSmule);
  const [url, setUrl] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [errMsg, setErrMsg] = useState<string>("");
  const [result, setResult] = useState<Resolved | null>(null);
  const [countdown, setCountdown] = useState<number>(0);
  const [history, setHistory] = useState<Item[]>([]);
  const [notice, setNotice] = useState(true);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("smulegrab.history");
      if (raw) setHistory(JSON.parse(raw));
    } catch {}
  }, []);

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);

  const persist = (next: Item[]) => {
    setHistory(next);
    try {
      localStorage.setItem("smulegrab.history", JSON.stringify(next));
    } catch {}
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg("");
    if (!isSmuleUrl(url)) {
      setState("error");
      setErrMsg("That's not a valid Smule URL. Try smule.com/recording/…");
      return;
    }
    setState("loading");
    try {
      const r = (await resolve({ data: { url: url.trim() } })) as Resolved;
      setResult(r);
      setState("ready");
      persist(
        [
          { id: crypto.randomUUID(), url: url.trim(), title: r.title, thumbnail: r.thumbnail, kind: r.kind, savedAt: Date.now() },
          ...history.filter((h) => h.url !== url.trim()),
        ].slice(0, 20),
      );
    } catch (err) {
      setState("error");
      setErrMsg(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  };

  const startDownload = () => {
    if (!result || countdown > 0) return;
    setCountdown(5);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          // Redirect to the CDN stream — browser handles the file
          window.open(result.streamUrl, "_blank", "noopener,noreferrer");
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  };

  const reset = () => {
    setState("idle");
    setResult(null);
    setUrl("");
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
                if (state === "error") { setState("idle"); setErrMsg(""); }
              }}
              className="w-full border-2 border-foreground bg-background pl-11 pr-4 py-4 font-sans text-sm outline-none placeholder:text-foreground/50 focus:bg-secondary"
            />
          </div>
          <button
            type="submit"
            disabled={state === "loading"}
            className="inline-flex items-center justify-center gap-2 border-2 border-foreground bg-primary px-6 py-4 font-display text-xs uppercase tracking-wider text-primary-foreground shadow-[4px_4px_0_0_var(--foreground)] transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_var(--foreground)] disabled:opacity-60"
          >
            {state === "loading" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {state === "loading" ? "FETCHING…" : "GET IT"}
          </button>
        </form>

        {state === "error" && errMsg && (
          <p className="mt-3 flex items-start gap-2 text-sm font-bold text-primary">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            {errMsg.toUpperCase()}
          </p>
        )}

        {state === "ready" && result && (
          <div className="mt-6 border-2 border-foreground bg-background shadow-[6px_6px_0_0_var(--foreground)]">
            <div className="flex flex-col gap-5 p-5 sm:flex-row">
              <div className="relative shrink-0">
                {result.thumbnail ? (
                  <img
                    src={result.thumbnail}
                    alt={result.title}
                    className="h-40 w-40 border-2 border-foreground object-cover"
                    width={160}
                    height={160}
                    loading="lazy"
                  />
                ) : (
                  <div className="grid h-40 w-40 place-items-center border-2 border-foreground bg-secondary">
                    {result.kind === "video" ? <Video className="h-8 w-8" /> : <Music className="h-8 w-8" />}
                  </div>
                )}
                <span className="absolute -bottom-2 -right-2 inline-flex items-center gap-1 border-2 border-foreground bg-primary px-2 py-0.5 font-display text-[10px] uppercase tracking-wider text-primary-foreground">
                  {result.kind === "video" ? <Video className="h-3 w-3" /> : <Music className="h-3 w-3" />}
                  {result.kind === "video" ? "MP4" : "MP3"}
                </span>
              </div>

              <div className="flex-1 min-w-0">
                <div className="font-display text-[10px] uppercase tracking-[0.2em] text-foreground/60">
                  Ready to download
                </div>
                <h3 className="mt-1 font-display text-xl uppercase leading-tight break-words">
                  {result.title}
                </h3>
                <p className="mt-2 text-xs text-foreground/60">
                  Source · <span className="font-mono">{result.contentType}</span>
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    onClick={startDownload}
                    disabled={countdown > 0}
                    className="inline-flex items-center gap-2 border-2 border-foreground bg-primary px-5 py-3 font-display text-xs uppercase tracking-wider text-primary-foreground shadow-[4px_4px_0_0_var(--foreground)] transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_var(--foreground)] disabled:opacity-70 disabled:hover:translate-y-0"
                  >
                    {countdown > 0 ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        DOWNLOADING IN {countdown}…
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
                    OPEN LINK
                  </a>
                  <button
                    onClick={reset}
                    className="inline-flex items-center gap-2 border-2 border-foreground bg-background px-4 py-3 font-display text-xs uppercase tracking-wider hover:bg-secondary"
                  >
                    <X className="h-3.5 w-3.5" />
                    NEW LINK
                  </button>
                </div>

                {countdown > 0 && (
                  <p className="mt-3 text-xs text-foreground/60">
                    Preparing your file… opens in a new tab in {countdown} second{countdown === 1 ? "" : "s"}.
                  </p>
                )}
              </div>
            </div>
          </div>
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
    </div>
  );
}
