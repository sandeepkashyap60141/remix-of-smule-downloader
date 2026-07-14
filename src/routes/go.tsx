import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Download, ExternalLink, ShieldCheck, Loader2, ArrowRight, Music, Video } from "lucide-react";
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
  const circumference = 2 * Math.PI * 54;
  const dash = (pct / 100) * circumference;

  return (
    <section className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-3xl items-center px-4 py-8 sm:px-6 sm:py-16">
      <div className="w-full">
        {!safe ? (
          <div className="border-2 border-foreground bg-card p-6 shadow-[8px_8px_0_0_var(--foreground)]">
            <p className="font-display text-sm uppercase tracking-wider">
              No download link provided.
            </p>
            <p className="mt-2 text-sm text-foreground/70">
              Head back and paste a Smule URL to get started.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_260px]">
            {/* Main card */}
            <div className="border-2 border-foreground bg-card shadow-[8px_8px_0_0_var(--foreground)] animate-scale-in">
              {/* Brand strip */}
              <div className="flex items-center justify-between border-b-2 border-foreground bg-background px-4 py-3">
                <div className="flex items-center gap-2">
                  <LogoMark size={32} tone="dark" />
                  <span className="font-display text-[10px] uppercase tracking-[0.25em]">
                    Smule Downloader
                  </span>
                </div>
                <span className="hidden items-center gap-1.5 border-2 border-foreground bg-secondary px-2 py-1 font-display text-[9px] uppercase tracking-widest sm:inline-flex">
                  <ShieldCheck className="h-3 w-3 text-primary" />
                  Direct CDN
                </span>
              </div>

              {/* Countdown ring */}
              <div className="flex flex-col items-center gap-4 px-4 py-8 text-center sm:px-8">
                <div className="relative h-32 w-32 sm:h-40 sm:w-40">
                  <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                    <circle
                      cx="60"
                      cy="60"
                      r="54"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="4"
                      className="text-foreground/15"
                    />
                    <circle
                      cx="60"
                      cy="60"
                      r="54"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="6"
                      strokeLinecap="square"
                      className="text-primary transition-[stroke-dashoffset] duration-1000 ease-linear"
                      strokeDasharray={circumference}
                      strokeDashoffset={circumference - dash}
                    />
                  </svg>
                  <div className="absolute inset-0 grid place-items-center">
                    {redirected ? (
                      <Loader2 className="h-8 w-8 animate-spin" />
                    ) : (
                      <div className="flex flex-col items-center">
                        <span className="font-display text-4xl font-black leading-none sm:text-5xl">
                          {count}
                        </span>
                        <span className="mt-1 font-display text-[9px] uppercase tracking-[0.25em] text-foreground/60">
                          seconds
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="w-full min-w-0">
                  <p className="font-display text-[10px] uppercase tracking-[0.25em] text-foreground/60">
                    {redirected ? "Opening now" : "Handing off to Smule CDN"}
                  </p>
                  <p className="mx-auto mt-1 line-clamp-2 max-w-md break-words font-display text-base uppercase leading-snug sm:text-lg">
                    {title || "Your download"}
                  </p>
                  <div className="mt-2 inline-flex items-center gap-1.5 border-2 border-foreground bg-secondary px-2 py-1 font-display text-[9px] uppercase tracking-[0.2em]">
                    {kind === "video" ? <Video className="h-3 w-3" /> : <Music className="h-3 w-3" />}
                    {kind === "video" ? "MP4 · Video" : "M4A · Audio"}
                  </div>
                </div>

                <a
                  href={forceUrl}
                  className="mt-2 inline-flex w-full items-center justify-center gap-2 border-2 border-foreground bg-primary px-5 py-3 font-display text-xs uppercase tracking-wider text-primary-foreground shadow-[4px_4px_0_0_var(--foreground)] transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_var(--foreground)] sm:w-auto"
                >
                  <Download className="h-4 w-4" />
                  Download now
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </div>

            {/* Side panel */}
            <aside className="flex flex-col gap-3">
              <div className="border-2 border-foreground bg-secondary p-4 shadow-[6px_6px_0_0_var(--foreground)]">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  <span className="font-display text-[10px] uppercase tracking-[0.25em]">
                    Safe & direct
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-foreground/70">
                  This file comes straight from Smule's own CDN. We never
                  re-host or transcode — you're just being handed off.
                </p>
              </div>

              <a
                href={safe}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 border-2 border-foreground bg-background p-3 font-display text-[10px] uppercase tracking-[0.2em] hover:bg-secondary"
              >
                <span className="inline-flex items-center gap-2">
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open in new tab
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </a>

              <p className="text-center font-display text-[10px] uppercase tracking-[0.2em] text-foreground/50">
                Redirecting in {count}s
              </p>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
