import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Download, ExternalLink, ShieldCheck, Music, Video, Zap } from "lucide-react";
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

  if (!safe) {
    return (
      <section className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-xl items-center px-4 py-10 sm:px-6">
        <div className="w-full border-2 border-foreground bg-card p-6 shadow-[8px_8px_0_0_var(--foreground)]">
          <p className="font-display text-sm uppercase tracking-wider">No download link provided.</p>
          <p className="mt-2 text-sm text-foreground/70">Head back and paste a Smule URL.</p>
        </div>
      </section>
    );
  }

  const elapsed = START - count;
  const pct = (elapsed / START) * 100;
  const circumference = 2 * Math.PI * 68;
  const dash = (pct / 100) * circumference;

  return (
    <section className="relative mx-auto w-full max-w-md px-4 py-6 sm:max-w-lg sm:py-12">
      {/* Ambient dotted grid on cream */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-40"
        style={{
          backgroundImage: "radial-gradient(var(--foreground) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      />

      {/* Top brand strip */}
      <div className="mb-4 flex items-center justify-between gap-3 sm:mb-6">
        <div className="flex min-w-0 items-center gap-2">
          <LogoMark size={26} tone="dark" />
          <span className="truncate font-display text-[11px] uppercase tracking-[0.25em]">
            Smule · Downloader
          </span>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 border-2 border-foreground bg-primary px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-widest text-primary-foreground">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary-foreground" />
          Live
        </span>
      </div>

      {/* Main cream card with orange accent shadow */}
      <div className="relative animate-scale-in border-2 border-foreground bg-card shadow-[8px_8px_0_0_var(--primary)]">
        {/* Header banner — orange stripe */}
        <div className="relative overflow-hidden border-b-2 border-foreground bg-primary px-5 py-3 text-primary-foreground">
          {/* diagonal stripes */}
          <div
            aria-hidden
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "repeating-linear-gradient(45deg, transparent 0 10px, var(--primary-foreground) 10px 12px)",
            }}
          />
          <div className="relative flex items-center justify-between gap-2">
            <p className="font-display text-[11px] uppercase tracking-[0.3em]">
              {redirected ? "Opening now" : "Fetching from CDN"}
            </p>
            <Zap className="h-4 w-4" />
          </div>
        </div>

        {/* Vinyl / disc — the hero */}
        <div className="relative grid place-items-center px-5 pt-8 pb-6 sm:pt-10 sm:pb-8">
          {/* sunburst rays behind */}
          <div
            aria-hidden
            className="absolute left-1/2 top-1/2 -z-0 h-64 w-64 -translate-x-1/2 -translate-y-1/2 opacity-25 sm:h-80 sm:w-80"
            style={{
              background:
                "conic-gradient(from 0deg, var(--primary) 0 12deg, transparent 12deg 30deg, var(--primary) 30deg 42deg, transparent 42deg 60deg, var(--primary) 60deg 72deg, transparent 72deg 90deg, var(--primary) 90deg 102deg, transparent 102deg 120deg, var(--primary) 120deg 132deg, transparent 132deg 150deg, var(--primary) 150deg 162deg, transparent 162deg 180deg, var(--primary) 180deg 192deg, transparent 192deg 210deg, var(--primary) 210deg 222deg, transparent 222deg 240deg, var(--primary) 240deg 252deg, transparent 252deg 270deg, var(--primary) 270deg 282deg, transparent 282deg 300deg, var(--primary) 300deg 312deg, transparent 312deg 330deg, var(--primary) 330deg 342deg, transparent 342deg 360deg)",
              clipPath: "circle(50% at 50% 50%)",
            }}
          />

          <div className="relative h-48 w-48 sm:h-56 sm:w-56">
            {/* Progress ring */}
            <svg viewBox="0 0 160 160" className="absolute inset-0 h-full w-full -rotate-90">
              <circle cx="80" cy="80" r="74" fill="var(--card)" stroke="var(--foreground)" strokeWidth="3" />
              <circle
                cx="80"
                cy="80"
                r="68"
                fill="none"
                stroke="var(--foreground)"
                strokeWidth="1"
                strokeDasharray="2 4"
                opacity="0.3"
              />
              <circle
                cx="80"
                cy="80"
                r="68"
                fill="none"
                stroke="var(--primary)"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference - dash}
                className="transition-[stroke-dashoffset] duration-1000 ease-linear"
              />
            </svg>

            {/* Inner label — like a vinyl center */}
            <div className="absolute inset-6 grid place-items-center rounded-full border-2 border-foreground bg-primary text-primary-foreground sm:inset-7">
              <div className="flex flex-col items-center">
                <span className="font-mono text-[9px] uppercase tracking-[0.25em] opacity-80">T minus</span>
                <span className="font-display text-6xl font-black leading-none tabular-nums sm:text-7xl">
                  {redirected ? "0" : count}
                </span>
                <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.25em] opacity-80">
                  {count === 1 ? "second" : "seconds"}
                </span>
              </div>
            </div>

            {/* tick marks */}
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground"
                style={{
                  transform: `translate(-50%, -50%) rotate(${i * 90}deg) translateY(-78px)`,
                }}
              />
            ))}
          </div>
        </div>

        {/* Track meta — sticker style */}
        <div className="mx-5 -mt-2 mb-5 border-2 border-foreground bg-secondary p-3 shadow-[3px_3px_0_0_var(--foreground)] sm:mx-7">
          <div className="mb-1 flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 border-2 border-foreground bg-card px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-widest">
              {kind === "video" ? <Video className="h-2.5 w-2.5" /> : <Music className="h-2.5 w-2.5" />}
              {kind === "video" ? "MP4" : "M4A"}
            </span>
            <span className="font-mono text-[9px] uppercase tracking-widest text-foreground/60">
              Now playing
            </span>
          </div>
          <p className="line-clamp-2 break-words font-display text-sm uppercase leading-tight sm:text-base">
            {title || "Your download"}
          </p>
        </div>

        {/* Big CTA */}
        <div className="px-5 pb-5 sm:px-7 sm:pb-7">
          <a
            href={forceUrl}
            className="group flex w-full items-center justify-between gap-2 border-2 border-foreground bg-foreground px-4 py-4 text-background shadow-[4px_4px_0_0_var(--primary)] transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_var(--primary)] active:translate-y-0 active:shadow-[2px_2px_0_0_var(--primary)]"
          >
            <span className="inline-flex items-center gap-2 font-display text-xs uppercase tracking-[0.15em]">
              <Download className="h-4 w-4" />
              Skip · Download now
            </span>
            <span className="font-mono text-lg leading-none transition-transform group-hover:translate-x-1">
              →
            </span>
          </a>

          <a
            href={safe}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-foreground/60 underline-offset-4 hover:text-primary hover:underline"
          >
            <ExternalLink className="h-3 w-3" />
            Open source on Smule
          </a>
        </div>

        {/* Footer stub — dashed */}
        <div className="flex items-center justify-center gap-2 border-t-2 border-dashed border-foreground/40 bg-secondary/40 px-4 py-2.5">
          <ShieldCheck className="h-3 w-3 shrink-0 text-primary" />
          <p className="font-mono text-[9px] uppercase leading-relaxed tracking-[0.2em] text-foreground/70">
            Direct stream · Never re-hosted
          </p>
        </div>
      </div>
    </section>
  );
}
