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

  if (!safe) {
    return (
      <section className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-xl items-center px-4 py-10 sm:px-6">
        <div className="w-full border-2 border-foreground bg-card p-6 shadow-[8px_8px_0_0_var(--foreground)]">
          <p className="font-display text-sm uppercase tracking-wider">No download link provided.</p>
          <p className="mt-2 text-sm text-foreground/70">
            Head back and paste a Smule URL to get started.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-xl px-4 py-8 sm:px-6 sm:py-14">
      <div className="w-full border-2 border-foreground bg-card shadow-[8px_8px_0_0_var(--foreground)] animate-scale-in">
        {/* Brand strip */}
        <div className="flex items-center justify-between gap-3 border-b-2 border-foreground bg-background px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <LogoMark size={28} tone="dark" />
            <span className="truncate font-display text-[10px] uppercase tracking-[0.25em]">
              Smule Downloader
            </span>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 border-2 border-foreground bg-secondary px-2 py-1 font-display text-[9px] uppercase tracking-widest">
            <ShieldCheck className="h-3 w-3 text-primary" />
            <span className="hidden xs:inline sm:inline">Direct CDN</span>
            <span className="xs:hidden sm:hidden">CDN</span>
          </span>
        </div>

        {/* Body — single column, generous vertical gaps */}
        <div className="flex flex-col items-center gap-6 px-5 py-8 text-center sm:gap-7 sm:px-8 sm:py-10">
          {/* Status label */}
          <p className="font-display text-[10px] uppercase tracking-[0.25em] text-foreground/60">
            {redirected ? "Opening now" : "Preparing your download"}
          </p>

          {/* One-slot progress area — swap ring ↔ loader in place */}
          <div className="relative grid h-36 w-36 place-items-center sm:h-44 sm:w-44">
            {redirected ? (
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
                <span className="font-display text-[9px] uppercase tracking-[0.25em] text-foreground/60">
                  Handing off
                </span>
              </div>
            ) : (
              <>
                <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full -rotate-90">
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
                <div className="relative flex flex-col items-center">
                  <span className="font-display text-5xl font-black leading-none sm:text-6xl">
                    {count}
                  </span>
                  <span className="mt-1.5 font-display text-[9px] uppercase tracking-[0.25em] text-foreground/60">
                    seconds
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Title + format */}
          <div className="flex w-full min-w-0 flex-col items-center gap-2">
            <p className="line-clamp-2 max-w-full break-words font-display text-base uppercase leading-snug sm:text-lg">
              {title || "Your download"}
            </p>
            <div className="inline-flex items-center gap-1.5 border-2 border-foreground bg-secondary px-2.5 py-1 font-display text-[9px] uppercase tracking-[0.2em]">
              {kind === "video" ? <Video className="h-3 w-3" /> : <Music className="h-3 w-3" />}
              {kind === "video" ? "MP4 · Video" : "M4A · Audio"}
            </div>
          </div>

          {/* Primary CTA */}
          <a
            href={forceUrl}
            className="inline-flex w-full items-center justify-center gap-2 border-2 border-foreground bg-primary px-5 py-3.5 font-display text-xs uppercase tracking-wider text-primary-foreground shadow-[4px_4px_0_0_var(--foreground)] transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_var(--foreground)]"
          >
            <Download className="h-4 w-4" />
            Download now
            <ArrowRight className="h-4 w-4" />
          </a>

          {/* Secondary — open in new tab */}
          <a
            href={safe}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-display text-[10px] uppercase tracking-[0.25em] text-foreground/70 underline-offset-4 hover:text-primary hover:underline"
          >
            <ExternalLink className="h-3 w-3" />
            Open in new tab
          </a>
        </div>

        {/* Footer note */}
        <div className="flex items-center justify-center gap-2 border-t-2 border-foreground bg-secondary/50 px-4 py-3 text-center">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" />
          <p className="font-display text-[9px] uppercase leading-relaxed tracking-[0.2em] text-foreground/70">
            Streams direct from Smule's CDN — never re-hosted
          </p>
        </div>
      </div>
    </section>
  );
}
