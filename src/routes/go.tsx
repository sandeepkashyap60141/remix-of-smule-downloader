import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Download, ExternalLink, ShieldCheck, Loader2 } from "lucide-react";
import { LogoMark } from "../components/site/LogoMark";

export const Route = createFileRoute("/go")({
  head: () => ({
    meta: [
      { title: "Preparing your download… — Smule Downloader" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "description", content: "Preparing your Smule download from the CDN." },
    ],
  }),
  validateSearch: (search: Record<string, unknown>) => ({
    to: typeof search.to === "string" ? search.to : "",
    title: typeof search.title === "string" ? search.title : "",
    kind: search.kind === "video" ? "video" : "audio",
  }),
  component: GoPage,
});

const START = 5;

function GoPage() {
  const { to, title, kind } = Route.useSearch();
  const [count, setCount] = useState(START);
  const [redirected, setRedirected] = useState(false);

  const safe = /^https?:\/\//i.test(to) ? to : "";
  const forceUrl = safe
    ? `/api/public/download?to=${encodeURIComponent(safe)}&title=${encodeURIComponent(title)}&kind=${kind}`
    : "";

  useEffect(() => {
    if (!safe) return;
    if (count <= 0) {
      setRedirected(true);
      window.location.replace(forceUrl);
      return;
    }
    const id = setTimeout(() => setCount((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [count, safe, forceUrl]);

  const pct = ((START - count) / START) * 100;

  return (
    <section className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-2xl items-center px-6 py-16">
      <div className="w-full border-2 border-foreground bg-card shadow-[10px_10px_0_0_var(--foreground)] animate-scale-in">
        {/* Header */}
        <div className="flex items-center gap-3 border-b-2 border-foreground bg-primary px-5 py-4 text-primary-foreground">
          <LogoMark size={40} tone="light" />
          <div className="min-w-0">
            <div className="font-display text-[10px] uppercase tracking-[0.25em] opacity-80">
              Smule Downloader
            </div>
            <div className="font-display text-lg uppercase leading-tight">
              Preparing your file…
            </div>
          </div>
        </div>

        <div className="p-6">
          {!safe ? (
            <div className="border-2 border-foreground bg-background p-4 text-sm">
              No download link provided. Head back and paste a Smule URL to get started.
            </div>
          ) : (
            <>
              {/* Big countdown */}
              <div className="flex flex-col items-center gap-4 border-2 border-foreground bg-background p-6 text-center">
                <div className="grid h-24 w-24 place-items-center border-2 border-foreground bg-secondary shadow-[4px_4px_0_0_var(--foreground)]">
                  {redirected ? (
                    <Loader2 className="h-10 w-10 animate-spin" />
                  ) : (
                    <span className="font-display text-5xl leading-none">{count}</span>
                  )}
                </div>
                <div>
                  <p className="font-display text-xs uppercase tracking-widest text-foreground/60">
                    Redirecting to Smule CDN
                  </p>
                  <p className="mt-1 font-display text-lg uppercase break-words">
                    {title || "Your download"}
                  </p>
                  <p className="mt-1 font-display text-[10px] uppercase tracking-widest text-primary">
                    {kind === "video" ? "MP4 · VIDEO" : "MP3 · AUDIO"}
                  </p>
                </div>

                {/* Progress bar */}
                <div className="relative h-3 w-full border-2 border-foreground bg-background">
                  <div
                    className="h-full bg-primary transition-all duration-1000 ease-linear"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <p className="text-xs text-foreground/60">
                  {redirected
                    ? "Opening now…"
                    : `Your download starts in ${count} second${count === 1 ? "" : "s"}.`}
                </p>
              </div>

              {/* Actions */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <a
                  href={forceUrl}
                  className="inline-flex items-center gap-2 border-2 border-foreground bg-primary px-5 py-3 font-display text-xs uppercase tracking-wider text-primary-foreground shadow-[4px_4px_0_0_var(--foreground)] transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_var(--foreground)]"
                >
                  <Download className="h-4 w-4" />
                  Force download
                </a>
                <a
                  href={safe}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border-2 border-foreground bg-background px-4 py-3 font-display text-xs uppercase tracking-wider hover:bg-secondary"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open CDN link
                </a>
                <span className="ml-auto inline-flex items-center gap-2 border-2 border-foreground bg-secondary px-3 py-2 font-display text-[10px] uppercase tracking-widest">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                  Direct from Smule CDN
                </span>
              </div>

              <p className="mt-4 text-xs text-foreground/60">
                We never re-host or transcode. This link is served directly by Smule's own CDN —
                you're being handed off in {count} second{count === 1 ? "" : "s"}.
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
