import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Download, ExternalLink, ShieldCheck, Loader2, Music, Video, Radio, Check } from "lucide-react";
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
const STEPS = ["Connecting", "Verifying", "Fetching", "Handing off"] as const;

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
          <p className="mt-2 text-sm text-foreground/70">
            Head back and paste a Smule URL to get started.
          </p>
        </div>
      </section>
    );
  }

  const elapsed = START - count;
  const activeStep = redirected ? STEPS.length - 1 : Math.min(Math.floor((elapsed / START) * STEPS.length), STEPS.length - 1);
  const ticketId = safe.length ? Math.abs(hash(safe)).toString(36).slice(0, 8).toUpperCase() : "XXXXXX";

  return (
    <section className="mx-auto w-full max-w-md px-4 py-6 sm:max-w-lg sm:py-12">
      {/* Boarding-pass style ticket */}
      <div className="relative animate-scale-in">
        {/* Perforation notches */}
        <div className="absolute left-0 top-1/2 z-10 hidden h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-background sm:block" />
        <div className="absolute right-0 top-1/2 z-10 hidden h-6 w-6 -translate-y-1/2 translate-x-1/2 rounded-full bg-background sm:block" />

        <div className="border-2 border-foreground bg-card shadow-[8px_8px_0_0_var(--foreground)]">
          {/* Header bar — ticket ID + status */}
          <div className="flex items-center justify-between gap-2 border-b-2 border-foreground bg-foreground px-4 py-2.5 text-background sm:px-5">
            <div className="flex min-w-0 items-center gap-2">
              <LogoMark size={22} tone="light" />
              <span className="truncate font-mono text-[10px] uppercase tracking-[0.2em]">
                TRANSFER · {ticketId}
              </span>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[9px] uppercase tracking-widest">
              <span className={`h-1.5 w-1.5 rounded-full ${redirected ? "bg-primary" : "animate-pulse bg-primary"}`} />
              LIVE
            </span>
          </div>

          {/* Top zone — big count + meta grid */}
          <div className="grid grid-cols-[auto_1fr] gap-4 border-b-2 border-dashed border-foreground/40 p-5 sm:gap-6 sm:p-7">
            {/* Massive tick number */}
            <div className="flex flex-col items-center justify-center border-2 border-foreground bg-secondary px-3 py-2 sm:px-4 sm:py-3">
              <span className="font-mono text-[8px] uppercase tracking-[0.25em] text-foreground/60">
                T–
              </span>
              <span className="font-display text-5xl font-black leading-none tabular-nums sm:text-6xl">
                {redirected ? "0" : count}
              </span>
              <span className="mt-0.5 font-mono text-[8px] uppercase tracking-[0.25em] text-foreground/60">
                sec
              </span>
            </div>

            {/* Meta rows */}
            <dl className="flex min-w-0 flex-col justify-center gap-2 text-left">
              <div className="min-w-0">
                <dt className="font-mono text-[9px] uppercase tracking-[0.2em] text-foreground/50">Track</dt>
                <dd className="line-clamp-2 break-words font-display text-sm uppercase leading-tight sm:text-base">
                  {title || "Your download"}
                </dd>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="inline-flex items-center gap-1 border border-foreground bg-background px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-widest">
                  {kind === "video" ? <Video className="h-2.5 w-2.5" /> : <Music className="h-2.5 w-2.5" />}
                  {kind === "video" ? "MP4" : "M4A"}
                </span>
                <span className="inline-flex items-center gap-1 border border-foreground bg-background px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-widest">
                  <Radio className="h-2.5 w-2.5 text-primary" />
                  CDN
                </span>
              </div>
            </dl>
          </div>

          {/* Segmented progress bar */}
          <div className="border-b-2 border-foreground px-5 py-4 sm:px-7">
            <div className="mb-2 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.2em] text-foreground/60">
              <span>Progress</span>
              <span>{Math.round(((elapsed) / START) * 100)}%</span>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {Array.from({ length: START }).map((_, i) => (
                <div
                  key={i}
                  className={`h-2.5 border-2 border-foreground transition-colors duration-300 ${
                    i < elapsed || redirected ? "bg-primary" : "bg-background"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Steps timeline */}
          <div className="border-b-2 border-foreground px-5 py-4 sm:px-7">
            <ol className="grid grid-cols-4 gap-1.5 sm:gap-2">
              {STEPS.map((s, i) => {
                const done = i < activeStep || (redirected && i === STEPS.length - 1);
                const active = i === activeStep && !done;
                return (
                  <li key={s} className="flex flex-col items-center gap-1.5 text-center">
                    <div
                      className={`grid h-6 w-6 place-items-center border-2 border-foreground ${
                        done ? "bg-primary text-primary-foreground" : active ? "bg-secondary" : "bg-background text-foreground/40"
                      }`}
                    >
                      {done ? (
                        <Check className="h-3 w-3" strokeWidth={3} />
                      ) : active ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <span className="font-mono text-[9px] font-bold">{i + 1}</span>
                      )}
                    </div>
                    <span
                      className={`font-mono text-[8px] uppercase leading-tight tracking-[0.15em] sm:text-[9px] ${
                        active ? "text-foreground" : done ? "text-foreground/70" : "text-foreground/40"
                      }`}
                    >
                      {s}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* CTA zone */}
          <div className="flex flex-col gap-3 p-5 sm:p-7">
            <a
              href={forceUrl}
              className="group inline-flex w-full items-center justify-between gap-2 border-2 border-foreground bg-primary px-4 py-3.5 text-primary-foreground shadow-[4px_4px_0_0_var(--foreground)] transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_var(--foreground)] active:translate-y-0 active:shadow-[2px_2px_0_0_var(--foreground)]"
            >
              <span className="inline-flex items-center gap-2 font-display text-xs uppercase tracking-wider">
                <Download className="h-4 w-4" />
                Skip · Download now
              </span>
              <span className="font-mono text-[9px] uppercase tracking-widest opacity-80 group-hover:opacity-100">
                →
              </span>
            </a>

            <a
              href={safe}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-foreground/60 underline-offset-4 hover:text-primary hover:underline"
            >
              <ExternalLink className="h-3 w-3" />
              Open source on Smule
            </a>
          </div>

          {/* Footer stub */}
          <div className="flex items-center justify-center gap-2 border-t-2 border-dashed border-foreground/40 bg-secondary/40 px-4 py-2.5">
            <ShieldCheck className="h-3 w-3 shrink-0 text-primary" />
            <p className="font-mono text-[8px] uppercase leading-relaxed tracking-[0.2em] text-foreground/70">
              Direct stream · Never re-hosted
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h << 5) - h + s.charCodeAt(i) | 0;
  return h;
}
