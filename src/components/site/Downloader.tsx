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

const mockFetch = (): Promise<Omit<Item, "id" | "savedAt" | "url">> =>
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
      1200,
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
    setPreview(await mockFetch());
    setState("ready");
  };

  const save = () => {
    if (!preview) return;
    persist([{ ...preview, id: crypto.randomUUID(), url, savedAt: Date.now() }, ...history].slice(0, 20));
    setState("idle");
    setPreview(null);
    setUrl("");
  };

  return (
    <div className={compact ? "" : "mx-auto max-w-3xl"}>
      <div className="border-2 border-foreground bg-card p-6 shadow-[8px_8px_0_0_var(--foreground)] md:p-8">
        {notice && (
          <div className="mb-5 flex items-start gap-3 border-2 border-foreground bg-secondary p-4 text-sm text-foreground">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="flex-1">
              <strong>DEMO MODE:</strong> UI is fully functional. Actual downloads need a backend
              connector (not included — Smule ToS).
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
                if (state === "error") setState("idle");
              }}
              className="w-full border-2 border-foreground bg-background pl-11 pr-4 py-4 font-sans text-sm outline-none placeholder:text-foreground/50 focus:bg-secondary"
            />
          </div>
          <button
            type="submit"
            disabled={state === "loading"}
            className="inline-flex items-center justify-center gap-2 border-2 border-foreground bg-primary px-6 py-4 font-display text-xs uppercase tracking-wider text-primary-foreground shadow-[4px_4px_0_0_var(--foreground)] transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_var(--foreground)] disabled:opacity-60"
          >
            {state === "loading" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {state === "loading" ? "FETCHING…" : "GET IT"}
          </button>
        </form>

        {state === "error" && (
          <p className="mt-3 text-sm font-bold text-primary">
            THAT'S NOT A VALID SMULE URL. TRY <code className="bg-secondary px-1.5">smule.com/recording/…</code>
          </p>
        )}

        {state === "ready" && preview && (
          <div className="mt-6 flex flex-col gap-4 border-2 border-foreground bg-background p-4 sm:flex-row sm:items-center">
            <img
              src={preview.thumbnail}
              alt=""
              className="h-24 w-24 border-2 border-foreground object-cover"
              width={96}
              height={96}
              loading="lazy"
            />
            <div className="flex-1">
              <h3 className="font-display text-lg uppercase">{preview.title}</h3>
              <p className="text-sm text-foreground/70">{preview.artist}</p>
              <p className="mt-1 text-xs text-foreground/60">DURATION {preview.duration}</p>
            </div>
            <div className="flex flex-col gap-2 sm:items-end">
              <div className="inline-flex border-2 border-foreground">
                {(["mp3", "mp4"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFormat(f)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 font-display text-xs uppercase tracking-wider transition ${
                      format === f ? "bg-primary text-primary-foreground" : "bg-background text-foreground"
                    }`}
                  >
                    {f === "mp3" ? <Music className="h-3 w-3" /> : <Video className="h-3 w-3" />}
                    {f.toUpperCase()}
                  </button>
                ))}
              </div>
              <button
                onClick={save}
                className="inline-flex items-center gap-1.5 border-2 border-foreground bg-foreground px-4 py-2 font-display text-xs uppercase tracking-wider text-background hover:bg-primary hover:text-primary-foreground"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                SAVE
              </button>
            </div>
          </div>
        )}
      </div>

      {history.length > 0 && !compact && (
        <div className="mt-8">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="font-display text-sm uppercase tracking-wider">RECENT SAVES</h4>
            <button
              onClick={() => persist([])}
              className="font-display text-xs uppercase tracking-wider text-primary hover:underline"
            >
              CLEAR
            </button>
          </div>
          <ul className="grid gap-2">
            {history.slice(0, 5).map((h) => (
              <li
                key={h.id}
                className="flex items-center gap-3 border-2 border-foreground bg-card p-3"
              >
                <img
                  src={h.thumbnail}
                  alt=""
                  className="h-10 w-10 border border-foreground object-cover"
                  width={40}
                  height={40}
                  loading="lazy"
                />
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-bold">{h.title}</p>
                  <p className="truncate text-xs text-foreground/60">{h.artist}</p>
                </div>
                <span className="font-display text-xs uppercase">{h.duration}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
