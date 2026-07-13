import { useEffect, useState } from "react";
import { Link2, Loader2, Music, Video, Download, CheckCircle2, Info, X } from "lucide-react";

type Item = {
  id: string;
  url: string;
  title: string;
  artist: string;
  duration: string;
  thumbnail: string;
  savedAt: number;
};

const isSmuleUrl = (u: string) => /^(https?:\/\/)?(www\.)?smule\.com\/.+/i.test(u.trim());

const mockFetch = (url: string): Promise<Omit<Item, "id" | "savedAt" | "url">> =>
  new Promise((resolve) =>
    setTimeout(
      () =>
        resolve({
          title: "Perfect (Duet Cover)",
          artist: "@karaoke_star & @nightingale",
          duration: "4:23",
          thumbnail:
            "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&h=400&fit=crop",
        }),
      1400,
    ),
  );

export function Downloader({ compact = false }: { compact?: boolean }) {
  const [url, setUrl] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [preview, setPreview] = useState<Omit<Item, "id" | "savedAt" | "url"> | null>(null);
  const [format, setFormat] = useState<"mp3" | "mp4">("mp3");
  const [history, setHistory] = useState<Item[]>([]);
  const [notice, setNotice] = useState(true);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("smulegrab.history");
      if (raw) setHistory(JSON.parse(raw));
    } catch {}
  }, []);

  const persist = (next: Item[]) => {
    setHistory(next);
    try {
      localStorage.setItem("smulegrab.history", JSON.stringify(next));
    } catch {}
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSmuleUrl(url)) {
      setState("error");
      return;
    }
    setState("loading");
    const data = await mockFetch(url);
    setPreview(data);
    setState("ready");
  };

  const save = () => {
    if (!preview) return;
    const item: Item = { ...preview, id: crypto.randomUUID(), url, savedAt: Date.now() };
    persist([item, ...history].slice(0, 20));
    setState("idle");
    setPreview(null);
    setUrl("");
  };

  return (
    <div className={compact ? "" : "mx-auto max-w-3xl"}>
      <div className="glass soft-shadow rounded-3xl p-6 md:p-8">
        {notice && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl bg-accent/60 p-4 text-sm text-accent-foreground">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="flex-1">
              <strong>Demo mode:</strong> UI is fully functional. Actual downloads require a
              backend connector (not included — Smule ToS).
            </p>
            <button onClick={() => setNotice(false)} aria-label="Dismiss">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <form onSubmit={submit} className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Link2 className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="url"
              placeholder="Paste Smule link (https://www.smule.com/...)"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (state === "error") setState("idle");
              }}
              className="w-full rounded-2xl border border-border bg-background pl-11 pr-4 py-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <button
            type="submit"
            disabled={state === "loading"}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-brand px-6 py-4 text-sm font-semibold text-primary-foreground shadow-md transition hover:opacity-90 disabled:opacity-60"
          >
            {state === "loading" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {state === "loading" ? "Fetching…" : "Get download"}
          </button>
        </form>

        {state === "error" && (
          <p className="mt-3 text-sm text-destructive">
            That doesn't look like a valid Smule URL. Try something like{" "}
            <code className="rounded bg-muted px-1.5 py-0.5">smule.com/recording/…</code>
          </p>
        )}

        {state === "ready" && preview && (
          <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center">
            <img
              src={preview.thumbnail}
              alt=""
              className="h-24 w-24 rounded-xl object-cover"
              width={96}
              height={96}
              loading="lazy"
            />
            <div className="flex-1">
              <h3 className="font-display text-lg font-semibold">{preview.title}</h3>
              <p className="text-sm text-muted-foreground">{preview.artist}</p>
              <p className="mt-1 text-xs text-muted-foreground">Duration {preview.duration}</p>
            </div>
            <div className="flex flex-col gap-2 sm:items-end">
              <div className="inline-flex rounded-full border border-border p-1">
                {(["mp3", "mp4"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFormat(f)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                      format === f
                        ? "bg-gradient-brand text-primary-foreground"
                        : "text-muted-foreground"
                    }`}
                  >
                    {f === "mp3" ? <Music className="h-3 w-3" /> : <Video className="h-3 w-3" />}
                    {f.toUpperCase()}
                  </button>
                ))}
              </div>
              <button
                onClick={save}
                className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2 text-xs font-semibold text-background hover:opacity-90"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Save to history
              </button>
            </div>
          </div>
        )}
      </div>

      {history.length > 0 && !compact && (
        <div className="mt-8">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Recent
            </h4>
            <button
              onClick={() => persist([])}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Clear
            </button>
          </div>
          <ul className="grid gap-2">
            {history.slice(0, 5).map((h) => (
              <li
                key={h.id}
                className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3"
              >
                <img
                  src={h.thumbnail}
                  alt=""
                  className="h-10 w-10 rounded-lg object-cover"
                  width={40}
                  height={40}
                  loading="lazy"
                />
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-medium">{h.title}</p>
                  <p className="truncate text-xs text-muted-foreground">{h.artist}</p>
                </div>
                <span className="text-xs text-muted-foreground">{h.duration}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
