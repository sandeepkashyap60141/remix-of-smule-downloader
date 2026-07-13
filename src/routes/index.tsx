import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Zap, Shield, Music, Video, Download, ArrowRight, Star, Check, X,
  Sparkles, Globe, Heart, Chrome, Smartphone, Play, ChevronDown, Quote,
} from "lucide-react";

import { Downloader } from "../components/site/Downloader";
import heroImg from "../assets/hero.jpg";
import cardAudio from "../assets/card-audio.jpg";
import cardVideo from "../assets/card-video.jpg";
import cardCollection from "../assets/card-collection.jpg";

const faqs = [
  ["Is SmuleGrab free?", "Yes. Our free tier lets you save unlimited previews in demo mode. Pro adds priority quality options and bulk history export."],
  ["Do I need an account?", "No. Paste a link and go — your history is stored privately in your browser."],
  ["Which formats are supported?", "MP3 (audio only) and MP4 (video with audio). Additional formats are available on Pro."],
  ["Does this work on mobile?", "Yes. SmuleGrab is a full PWA — install it from your browser's menu on iOS and Android."],
  ["Can I download other people's performances?", "You can save public performances. Please respect the creators and Smule's terms."],
  ["Where are my files stored?", "In demo mode, previews are held in memory. Your history is local — nothing is uploaded."],
  ["Is my link kept private?", "Yes. We never store or log the URLs you paste."],
  ["Do you offer a browser extension?", "Yes. Chrome, Edge, and Firefox extensions are on the browser extension page."],
  ["What quality do I get?", "Highest available from the source — up to 320 kbps audio and 1080p video."],
  ["Can I batch download?", "Bulk downloads are on the Pro plan and via the browser extension."],
  ["Does SmuleGrab store my songs?", "No. All processing happens on-demand. Nothing is retained server-side."],
  ["Is there a desktop app?", "The PWA installs as a desktop app on macOS, Windows, and Linux."],
] as const;

const testimonials = [
  { name: "Amelia R.", role: "Karaoke lover", quote: "Finally, a Smule downloader that doesn't look like it was built in 2011. Beautiful and fast." },
  { name: "Marcus L.", role: "Vocal coach", quote: "I use SmuleGrab to archive student performances for review. The preview card is a nice touch." },
  { name: "Priya S.", role: "Content creator", quote: "The gradient. The typography. The vibes. It just works. 10/10." },
  { name: "Kenji T.", role: "Duet enthusiast", quote: "Been using this weekly for months. Never let me down." },
] as const;

const compareRows = [
  ["Free forever", true, true, false],
  ["No ads, no popups", true, false, false],
  ["MP3 + MP4 support", true, true, true],
  ["Preview before download", true, false, false],
  ["Private history", true, false, false],
  ["Dark mode", true, false, false],
  ["Browser extension", true, false, true],
] as const;

const explore = [
  {
    tag: "For singers",
    title: "Audio downloader",
    desc: "Save your covers as pristine MP3 files with metadata preserved.",
    to: "/audio-downloader" as const,
    img: cardAudio,
  },
  {
    tag: "For creators",
    title: "Video downloader",
    desc: "Grab full HD duet videos with synced audio, ready to reshare.",
    to: "/video-downloader" as const,
    img: cardVideo,
  },
  {
    tag: "For collectors",
    title: "Profile downloader",
    desc: "Archive an entire artist's public catalog in a single sitting.",
    to: "/profile-downloader" as const,
    img: cardCollection,
  },
] as const;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SmuleGrab — The beautiful Smule downloader" },
      {
        name: "description",
        content:
          "Paste any Smule link and save it as MP3 or MP4 in seconds. Free, private, and beautifully crafted for singers and creators.",
      },
      { property: "og:title", content: "SmuleGrab — The beautiful Smule downloader" },
      { property: "og:description", content: "Free Smule downloader. Paste a link, get MP3 or MP4 in seconds." },
      { property: "og:url", content: "/" },
    ],
    links: [{ rel: "canonical", href: "/" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "SmuleGrab",
          applicationCategory: "MultimediaApplication",
          operatingSystem: "Web, iOS, Android",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          aggregateRating: { "@type": "AggregateRating", ratingValue: "4.8", reviewCount: "2143" },
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map(([q, a]) => ({
            "@type": "Question",
            name: q,
            acceptedAnswer: { "@type": "Answer", text: a },
          })),
        }),
      },
    ],
  }),
  component: Home,
});

function useCountUp(target: number, duration = 1400) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return n;
}

function Counter({ value, suffix, label }: { value: number; suffix?: string; label: string }) {
  const n = useCountUp(value);
  return (
    <div className="text-center">
      <div className="font-display text-4xl font-bold md:text-6xl">
        {n.toLocaleString()}
        {suffix}
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

function Home() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-40 -left-40 h-[40rem] w-[40rem] rounded-full bg-lavender opacity-40 blur-3xl" />
          <div className="absolute top-40 -right-40 h-[36rem] w-[36rem] rounded-full bg-gradient-brand opacity-20 blur-3xl" />
        </div>

        <div className="relative mx-auto grid max-w-7xl gap-12 px-6 py-16 md:grid-cols-[1.1fr_1fr] md:py-24 md:gap-8 md:items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
              <Sparkles className="h-3 w-3 text-primary" />
              New — dark mode & format picker
            </p>
            <h1 className="mt-6 font-display text-5xl font-bold tracking-tight md:text-7xl">
              Save every <span className="text-gradient-brand">Smule moment</span> in one click.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-muted-foreground">
              SmuleGrab turns any Smule link into a pristine MP3 or MP4. Beautifully designed,
              private by default, and free to try today.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/download"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-brand px-6 py-3.5 text-sm font-semibold text-primary-foreground shadow-md hover:opacity-90"
              >
                Start downloading <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/pricing"
                className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-6 py-3.5 text-sm font-semibold hover:bg-accent"
              >
                See pricing
              </Link>
            </div>
            <div className="mt-8 flex items-center gap-4 text-sm text-muted-foreground">
              <div className="flex -space-x-2">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-8 w-8 rounded-full border-2 border-background bg-gradient-brand"
                  />
                ))}
              </div>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star key={i} className="h-4 w-4 fill-current text-amber-500" />
                ))}
                <span className="ml-1 font-medium text-foreground">4.8</span>
                <span>from 2,100+ singers</span>
              </div>
            </div>
          </div>

          <div className="relative animate-float">
            <div className="absolute -inset-6 rounded-[2rem] bg-gradient-brand opacity-30 blur-2xl" />
            <img
              src={heroImg}
              alt="SmuleGrab in a warm sunlit workspace"
              width={1600}
              height={1200}
              className="relative rounded-[2rem] object-cover shadow-2xl"
            />
            <div className="absolute -bottom-6 -left-6 flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-lg">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-brand text-primary-foreground">
                <Play className="h-4 w-4 fill-current" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Now saving</p>
                <p className="text-sm font-semibold">Perfect (Duet)</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST BAR */}
      <section className="border-y border-border/60 bg-muted/40">
        <div className="mx-auto max-w-7xl px-6 py-10">
          <p className="text-center text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Loved by singers featured in
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-12 gap-y-4 opacity-70">
            {["The Sing Times", "KaraokeToday", "VocalCoach Weekly", "Duet Digest", "Mic Drop", "SingerHub"].map(
              (n) => (
                <span key={n} className="font-display text-lg font-semibold tracking-tight">
                  {n}
                </span>
              ),
            )}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="mx-auto max-w-7xl px-6 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Why SmuleGrab</p>
          <h2 className="mt-3 font-display text-4xl font-bold md:text-5xl">
            Built with care for people who sing.
          </h2>
        </div>
        <div className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            { i: Zap, t: "Blazing fast", d: "Fetch and preview in under 2 seconds." },
            { i: Shield, t: "Truly private", d: "URLs and history stay on your device." },
            { i: Music, t: "Studio quality", d: "Up to 320 kbps audio, no re-encoding." },
            { i: Globe, t: "Works everywhere", d: "Mac, Windows, iOS, Android — one link." },
          ].map(({ i: I, t, d }) => (
            <div key={t} className="glass rounded-3xl p-6 transition hover:-translate-y-1">
              <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-brand text-primary-foreground">
                <I className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold">{t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="border-y border-border bg-accent/30">
        <div className="mx-auto max-w-7xl px-6 py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">How it works</p>
            <h2 className="mt-3 font-display text-4xl font-bold md:text-5xl">Three steps. That's it.</h2>
          </div>
          <div className="relative mt-16 grid gap-8 md:grid-cols-3">
            {[
              ["01", "Paste your Smule link", "Copy any performance URL from Smule and drop it in."],
              ["02", "Choose format", "Pick MP3 for audio or MP4 for the full video experience."],
              ["03", "Save & enjoy", "Download instantly and revisit from your private history."],
            ].map(([n, t, d]) => (
              <div key={n} className="relative rounded-3xl bg-card p-8 shadow-sm">
                <div className="font-display text-6xl font-bold text-gradient-brand">{n}</div>
                <h3 className="mt-4 font-display text-xl font-semibold">{t}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* DOWNLOADER DEMO */}
      <section className="mx-auto max-w-7xl px-6 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Try it now</p>
          <h2 className="mt-3 font-display text-4xl font-bold md:text-5xl">Take it for a spin.</h2>
          <p className="mt-4 text-muted-foreground">
            Paste a Smule link below to see the full flow — preview, format picker, and history.
          </p>
        </div>
        <div className="mt-12">
          <Downloader />
        </div>
      </section>

      {/* FORMATS */}
      <section className="border-y border-border bg-muted/40">
        <div className="mx-auto max-w-7xl px-6 py-24">
          <div className="grid gap-12 md:grid-cols-2 md:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">Formats & quality</p>
              <h2 className="mt-3 font-display text-4xl font-bold md:text-5xl">
                Pristine audio. Cinematic video.
              </h2>
              <p className="mt-4 text-muted-foreground">
                Pick the format that fits your use — no re-encoding, no watermarks, no loss.
              </p>
              <ul className="mt-8 space-y-3">
                {[
                  "MP3 at 128, 192, 256, and 320 kbps",
                  "MP4 at 480p, 720p, and 1080p",
                  "Preserves original metadata & cover art",
                  "Optional M4A and WAV on Pro",
                ].map((f) => (
                  <li key={f} className="flex items-center gap-3 text-sm">
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-gradient-brand text-primary-foreground">
                      <Check className="h-3 w-3" />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { i: Music, l: "MP3", k: "Audio only" },
                { i: Video, l: "MP4", k: "Full video" },
                { i: Download, l: "M4A", k: "Apple friendly" },
                { i: Zap, l: "WAV", k: "Studio grade" },
              ].map(({ i: I, l, k }) => (
                <div key={l} className="glass rounded-3xl p-6">
                  <I className="h-6 w-6 text-primary" />
                  <p className="mt-6 font-display text-2xl font-bold">{l}</p>
                  <p className="text-xs text-muted-foreground">{k}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* EXPLORE (editorial cards) */}
      <section className="mx-auto max-w-7xl px-6 py-24">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">Explore</p>
            <h2 className="mt-3 font-display text-4xl font-bold md:text-5xl">One tool, three ways.</h2>
          </div>
          <Link to="/download" className="hidden text-sm font-semibold text-primary hover:underline md:inline-flex">
            View all tools →
          </Link>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {explore.map((e) => (
            <Link
              key={e.title}
              to={e.to}
              className="group overflow-hidden rounded-3xl bg-card shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
            >
              <div className="aspect-[4/5] overflow-hidden">
                <img
                  src={e.img}
                  alt={e.title}
                  width={1000}
                  height={1200}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
              </div>
              <div className="p-6">
                <p className="text-xs font-semibold uppercase tracking-widest text-primary">{e.tag}</p>
                <h3 className="mt-2 font-display text-2xl font-bold">{e.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{e.desc}</p>
                <p className="mt-4 inline-flex items-center gap-1 text-sm font-semibold">
                  Explore <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* COMPARISON */}
      <section className="border-y border-border bg-accent/30">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">The difference</p>
            <h2 className="mt-3 font-display text-4xl font-bold md:text-5xl">How we compare.</h2>
          </div>
          <div className="mt-12 overflow-hidden rounded-3xl border border-border bg-card">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="p-4 text-left" />
                  <th className="p-4 text-center font-display text-base">
                    <span className="text-gradient-brand">SmuleGrab</span>
                  </th>
                  <th className="p-4 text-center font-medium text-muted-foreground">Downloader A</th>
                  <th className="p-4 text-center font-medium text-muted-foreground">Downloader B</th>
                </tr>
              </thead>
              <tbody>
                {compareRows.map(([label, ...vals]) => (
                  <tr key={label as string} className="border-b border-border last:border-0">
                    <td className="p-4 font-medium">{label}</td>
                    {(vals as boolean[]).map((v, i) => (
                      <td key={i} className="p-4 text-center">
                        {v ? (
                          <Check className="mx-auto h-5 w-5 text-primary" />
                        ) : (
                          <X className="mx-auto h-5 w-5 text-muted-foreground/50" />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* COUNTERS */}
      <section className="mx-auto max-w-7xl px-6 py-24">
        <div className="grid gap-8 md:grid-cols-4">
          <Counter value={1240000} suffix="+" label="Songs saved" />
          <Counter value={82000} suffix="+" label="Happy singers" />
          <Counter value={147} label="Countries" />
          <Counter value={48} suffix="★" label="4.8 rating" />
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="border-y border-border bg-muted/40">
        <div className="mx-auto max-w-7xl px-6 py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">Reviews</p>
            <h2 className="mt-3 font-display text-4xl font-bold md:text-5xl">Words from the community.</h2>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {testimonials.map((t) => (
              <figure key={t.name} className="glass rounded-3xl p-6">
                <Quote className="h-6 w-6 text-primary" />
                <blockquote className="mt-4 text-sm">{t.quote}</blockquote>
                <figcaption className="mt-6">
                  <p className="text-sm font-semibold">{t.name}</p>
                  <p className="text-xs text-muted-foreground">{t.role}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING PREVIEW */}
      <section className="mx-auto max-w-7xl px-6 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Pricing</p>
          <h2 className="mt-3 font-display text-4xl font-bold md:text-5xl">Free forever. Pro when you're ready.</h2>
        </div>
        <div className="mx-auto mt-12 grid max-w-4xl gap-6 md:grid-cols-2">
          {[
            { name: "Free", price: "$0", tag: "Get started", features: ["Unlimited previews", "MP3 + MP4", "Private history", "Dark mode"], cta: "Start free", to: "/download" as const, glow: false },
            { name: "Pro", price: "$4", tag: "Per month", features: ["Everything in Free", "Bulk downloads", "Studio-grade WAV", "Priority support"], cta: "Go Pro", to: "/pricing" as const, glow: true },
          ].map((p) => (
            <div
              key={p.name}
              className={`relative rounded-3xl p-8 ${
                p.glow ? "bg-gradient-brand text-primary-foreground soft-shadow" : "bg-card border border-border"
              }`}
            >
              <p className={`text-xs font-semibold uppercase tracking-widest ${p.glow ? "opacity-80" : "text-primary"}`}>
                {p.name}
              </p>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="font-display text-5xl font-bold">{p.price}</span>
                <span className={p.glow ? "opacity-70" : "text-muted-foreground"}>/mo</span>
              </div>
              <ul className="mt-6 space-y-2 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <Check className="h-4 w-4" /> {f}
                  </li>
                ))}
              </ul>
              <Link
                to={p.to}
                className={`mt-8 inline-flex w-full items-center justify-center rounded-full px-5 py-3 text-sm font-semibold ${
                  p.glow ? "bg-white text-plum" : "bg-foreground text-background"
                }`}
              >
                {p.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* EXTENSION + APP */}
      <section className="mx-auto max-w-7xl px-6 py-12">
        <div className="grid gap-6 md:grid-cols-2">
          {[
            { i: Chrome, t: "Browser extension", d: "Save straight from Smule.com with one click.", to: "/browser-extension" as const },
            { i: Smartphone, t: "Mobile app (PWA)", d: "Install SmuleGrab from your phone browser.", to: "/mobile-app" as const },
          ].map(({ i: I, t, d, to }) => (
            <Link
              key={t}
              to={to}
              className="group flex items-center gap-6 rounded-3xl bg-gradient-brand p-8 text-primary-foreground transition hover:opacity-95"
            >
              <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-white/15">
                <I className="h-7 w-7" />
              </div>
              <div className="flex-1">
                <h3 className="font-display text-2xl font-bold">{t}</h3>
                <p className="text-sm opacity-80">{d}</p>
              </div>
              <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
            </Link>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-border bg-muted/40">
        <div className="mx-auto max-w-3xl px-6 py-24">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">FAQ</p>
            <h2 className="mt-3 font-display text-4xl font-bold md:text-5xl">Questions, answered.</h2>
          </div>
          <div className="mt-12 divide-y divide-border rounded-3xl border border-border bg-card">
            {faqs.map(([q, a], i) => (
              <button
                key={q}
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="w-full px-6 py-5 text-left"
              >
                <div className="flex items-center justify-between gap-4">
                  <span className="font-medium">{q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition ${openFaq === i ? "rotate-180" : ""}`}
                  />
                </div>
                {openFaq === i && <p className="mt-3 text-sm text-muted-foreground">{a}</p>}
              </button>
            ))}
          </div>
          <p className="mt-8 text-center text-sm text-muted-foreground">
            Still curious?{" "}
            <Link to="/faq" className="font-semibold text-primary hover:underline">
              See the full FAQ
            </Link>
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-6 py-24">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-brand p-12 text-primary-foreground md:p-20">
          <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
          <div className="relative mx-auto max-w-2xl text-center">
            <Heart className="mx-auto h-8 w-8" />
            <h2 className="mt-4 font-display text-4xl font-bold md:text-6xl">
              Save your first Smule performance today.
            </h2>
            <p className="mt-4 opacity-80">Free forever. No account required.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                to="/download"
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-plum shadow-md hover:opacity-90"
              >
                Get started free <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/pricing"
                className="inline-flex items-center gap-2 rounded-full border border-white/30 px-6 py-3.5 text-sm font-semibold hover:bg-white/10"
              >
                See pricing
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
