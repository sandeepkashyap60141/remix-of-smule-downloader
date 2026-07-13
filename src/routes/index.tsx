import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Zap, Shield, Music, Video, Download, ArrowRight, Star, Check,
  Sparkles, Globe, Chrome, Smartphone, Plus, Minus,
} from "lucide-react";

import { Downloader } from "../components/site/Downloader";
import heroImg from "../assets/hero.jpg";
import cardAudio from "../assets/card-audio.jpg";
import cardVideo from "../assets/card-video.jpg";
import cardCollection from "../assets/card-collection.jpg";

const faqs = [
  ["Is SmuleGrab free?", "Yes. The free tier lets you save unlimited previews in demo mode. Pro adds priority quality options and bulk history export."],
  ["Do I need an account?", "No. Paste a link and go — your history is stored privately in your browser."],
  ["Which formats are supported?", "MP3 (audio only) and MP4 (video with audio). M4A and WAV on Pro."],
  ["Does this work on mobile?", "Yes. Install it from your browser menu on iOS or Android as a PWA."],
  ["Where are my files stored?", "In demo mode, previews are held in memory. History is local — nothing is uploaded."],
  ["Is my link kept private?", "Yes. We never log or store the URLs you paste."],
  ["Do you offer a browser extension?", "Yes. Chrome, Edge, and Firefox extensions are on the extension page."],
  ["What quality do I get?", "The highest the source offers — up to 320 kbps audio and 1080p video."],
] as const;

const testimonials = [
  { name: "AMELIA R.", role: "Karaoke lover", quote: "Finally, a Smule downloader that doesn't look like it was built in 2011." },
  { name: "MARCUS L.", role: "Vocal coach", quote: "I archive student performances weekly. The preview card is a nice touch." },
  { name: "PRIYA S.", role: "Content creator", quote: "The typography. The color. The vibes. It just works." },
  { name: "KENJI T.", role: "Duet enthusiast", quote: "Been using this for months. Never let me down." },
] as const;

const modes = [
  { n: "01", tag: "FOR SINGERS", title: "AUDIO GRAB", desc: "Save your covers as pristine MP3 with metadata preserved.", to: "/audio-downloader" as const, img: cardAudio, rotate: "-rotate-2" },
  { n: "02", tag: "FOR CREATORS", title: "VIDEO GRAB", desc: "Grab full HD duet videos with synced audio, ready to reshare.", to: "/video-downloader" as const, img: cardVideo, rotate: "rotate-1" },
  { n: "03", tag: "FOR COLLECTORS", title: "PROFILE GRAB", desc: "Archive an entire artist's public catalog in one sitting.", to: "/profile-downloader" as const, img: cardCollection, rotate: "-rotate-1" },
];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SmuleGrab — Paste. Pick. Save. The bold Smule downloader." },
      { name: "description", content: "Paste any Smule link and save it as MP3 or MP4 in seconds. Free, private, and unmistakably designed." },
      { property: "og:title", content: "SmuleGrab — Paste. Pick. Save." },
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
    <div>
      <div className="font-display text-5xl uppercase md:text-7xl">
        {n.toLocaleString()}{suffix}
      </div>
      <p className="mt-2 font-display text-xs uppercase tracking-widest text-foreground/60">{label}</p>
    </div>
  );
}

function Marquee({ items }: { items: string[] }) {
  return (
    <div className="overflow-hidden border-y-2 border-foreground bg-secondary py-3">
      <div className="flex whitespace-nowrap font-display text-xl uppercase [animation:scroll_45s_linear_infinite] md:text-2xl">
        {Array.from({ length: 4 }).map((_, i) => (
          <span key={i} className="mx-4 flex items-center gap-4">
            {items.map((t) => (
              <span key={t} className="flex items-center gap-4">
                {t} <span className="text-primary">✦</span>
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}

function Home() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden bg-background">
        {/* corner arrow decoration */}
        <div className="pointer-events-none absolute -right-8 top-8 hidden rotate-45 text-primary md:block">
          <svg width="140" height="140" viewBox="0 0 100 100" fill="currentColor">
            <path d="M50 5 L95 55 L60 55 L60 95 L40 95 L40 55 L5 55 Z" stroke="var(--foreground)" strokeWidth="3" />
          </svg>
        </div>

        <div className="relative mx-auto grid max-w-[1400px] gap-16 px-6 pb-24 pt-16 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:pt-24">
          <div>
            <span className="inline-flex items-center gap-2 border-2 border-foreground bg-secondary px-3 py-1.5 font-display text-xs uppercase tracking-wider shadow-[3px_3px_0_0_var(--foreground)]">
              <span className="h-2 w-2 rounded-full bg-primary" /> NO LOGIN. NO ADS.
            </span>
            <h1 className="mt-8 font-display text-[3.5rem] uppercase leading-[0.9] tracking-tight md:text-[6rem] lg:text-[7rem]">
              PASTE.<br />
              PICK.<br />
              <span className="text-primary">SAVE IT.</span>
            </h1>
            <p className="mt-8 max-w-xl text-base text-foreground/80 md:text-lg">
              Ten absurdly simple ways to grab any <strong>Smule performance</strong> — save as
              MP3, MP4, or an entire profile archive without leaving your chair.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link
                to="/download"
                className="inline-flex items-center gap-2 border-2 border-foreground bg-primary px-7 py-4 font-display text-sm uppercase tracking-wider text-primary-foreground shadow-[6px_6px_0_0_var(--foreground)] transition hover:-translate-y-0.5 hover:shadow-[8px_8px_0_0_var(--foreground)]"
              >
                GRAB A LINK →
              </Link>
              <Link to="/pricing" className="font-display text-sm uppercase tracking-wider underline decoration-primary decoration-4 underline-offset-4 hover:text-primary">
                or see pricing
              </Link>
            </div>
          </div>

          {/* framed image */}
          <div className="relative mx-auto w-full max-w-[520px]">
            <div className="absolute -left-3 -top-3 h-full w-full border-2 border-foreground bg-foreground" />
            <div className="relative border-2 border-foreground bg-background">
              <img
                src={heroImg}
                alt="Smule performance saved in a sunlit workspace"
                width={1600}
                height={2000}
                className="aspect-[4/5] w-full object-cover"
              />
              <div className="flex items-center justify-between border-t-2 border-foreground bg-background px-4 py-2">
                <span className="font-display text-sm uppercase">BELLAGIO · ITALY</span>
                <span className="font-display text-xs uppercase text-foreground/60">SAVED · 04:23</span>
              </div>
            </div>
            {/* yellow badge */}
            <div className="absolute -left-6 -top-6 flex h-20 w-20 -rotate-6 flex-col items-center justify-center border-2 border-foreground bg-secondary shadow-[3px_3px_0_0_var(--foreground)]">
              <span className="font-display text-[10px] uppercase leading-none">LIVE</span>
              <span className="font-display text-base uppercase leading-none">18:42</span>
            </div>
            {/* orange tag */}
            <div className="absolute -bottom-4 -right-4 rotate-3 border-2 border-foreground bg-primary px-4 py-2 font-display text-xs uppercase tracking-wider text-primary-foreground shadow-[3px_3px_0_0_var(--foreground)]">
              ✦ NOW SAVING
            </div>
          </div>
        </div>
      </section>

      {/* MARQUEE */}
      <Marquee items={["MP3", "MP4", "M4A", "WAV", "1080P", "320KBPS", "PRIVATE", "NO ADS", "FREE"]} />

      {/* THREE MODES (editorial cards) */}
      <section id="modes" className="mx-auto max-w-[1400px] px-6 py-24">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <div>
            <span className="font-display text-xs uppercase tracking-widest text-primary">✦ PICK A MODE</span>
            <h2 className="mt-3 font-display text-5xl uppercase leading-none md:text-7xl">
              ONE TOOL.<br /> THREE WAYS.
            </h2>
          </div>
          <p className="max-w-sm text-foreground/70">
            Whether you're saving a single duet, a full-HD video, or an entire artist's catalog —
            there's a grab for that.
          </p>
        </div>

        <div className="mt-16 grid gap-8 md:grid-cols-3">
          {modes.map((m) => (
            <Link key={m.n} to={m.to} className={`group block ${m.rotate} transition hover:rotate-0`}>
              <div className="border-2 border-foreground bg-card shadow-[8px_8px_0_0_var(--foreground)] transition group-hover:-translate-x-1 group-hover:-translate-y-1 group-hover:shadow-[12px_12px_0_0_var(--foreground)]">
                <div className="relative border-b-2 border-foreground">
                  <img src={m.img} alt={m.title} width={800} height={1000} loading="lazy" className="aspect-[4/5] w-full object-cover" />
                  <span className="absolute left-3 top-3 border-2 border-foreground bg-secondary px-2 py-1 font-display text-[10px] uppercase tracking-wider">
                    №{m.n} · {m.tag}
                  </span>
                </div>
                <div className="p-6">
                  <h3 className="font-display text-2xl uppercase">{m.title}</h3>
                  <p className="mt-2 text-sm text-foreground/70">{m.desc}</p>
                  <p className="mt-4 inline-flex items-center gap-1 font-display text-xs uppercase tracking-wider text-primary">
                    OPEN <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* DOWNLOADER */}
      <section className="border-y-2 border-foreground bg-secondary">
        <div className="mx-auto max-w-[1400px] px-6 py-24">
          <div className="mx-auto max-w-2xl text-center">
            <span className="font-display text-xs uppercase tracking-widest text-primary">✦ TRY IT LIVE</span>
            <h2 className="mt-3 font-display text-5xl uppercase leading-none md:text-7xl">
              PASTE ANY<br /> SMULE LINK.
            </h2>
            <p className="mt-6 text-foreground/70">
              Drop a URL below and watch it turn into a preview card — pick MP3 or MP4 and save.
            </p>
          </div>
          <div className="mt-12">
            <Downloader />
          </div>
        </div>
      </section>

      {/* FEATURE GRID */}
      <section className="mx-auto max-w-[1400px] px-6 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <span className="font-display text-xs uppercase tracking-widest text-primary">✦ WHY SMULEGRAB</span>
          <h2 className="mt-3 font-display text-5xl uppercase leading-none md:text-7xl">
            BUILT LIKE<br /> A CASSETTE.
          </h2>
          <p className="mt-6 text-foreground/70">Chunky. Reliable. Something you keep on the shelf.</p>
        </div>

        <div className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            { I: Zap, t: "BLAZING FAST", d: "Fetch and preview in under two seconds." },
            { I: Shield, t: "PRIVATE", d: "URLs and history live on your device — never uploaded." },
            { I: Music, t: "STUDIO GRADE", d: "Up to 320 kbps audio. Zero re-encoding." },
            { I: Globe, t: "EVERYWHERE", d: "Mac, Windows, iOS, Android — one link, all devices." },
            { I: Video, t: "FULL HD", d: "1080p MP4 with synced audio, no watermarks." },
            { I: Download, t: "NO SIGNUP", d: "No account. No email. No cookie banner." },
            { I: Chrome, t: "EXTENSION", d: "Grab straight from Smule with one click." },
            { I: Sparkles, t: "OPEN SOURCE", d: "The extension code is on GitHub. Audit away." },
          ].map(({ I, t, d }, i) => (
            <div
              key={t}
              className={`border-2 border-foreground bg-card p-6 shadow-[4px_4px_0_0_var(--foreground)] ${
                i % 2 === 0 ? "-rotate-1" : "rotate-1"
              } transition hover:rotate-0`}
            >
              <div className="grid h-11 w-11 place-items-center border-2 border-foreground bg-primary text-primary-foreground">
                <I className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-xl uppercase">{t}</h3>
              <p className="mt-2 text-sm text-foreground/70">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="border-y-2 border-foreground bg-foreground text-background">
        <div className="mx-auto max-w-[1400px] px-6 py-24">
          <div className="mx-auto max-w-2xl text-center">
            <span className="font-display text-xs uppercase tracking-widest text-primary">✦ HOW IT WORKS</span>
            <h2 className="mt-3 font-display text-5xl uppercase leading-none text-background md:text-7xl">
              THREE STEPS.<br /> THAT'S IT.
            </h2>
          </div>
          <div className="mt-16 grid gap-8 md:grid-cols-3">
            {[
              ["01", "PASTE THE LINK", "Copy any Smule performance URL and drop it in the box."],
              ["02", "PICK A FORMAT", "MP3 for audio. MP4 for the full video experience."],
              ["03", "SAVE & ENJOY", "Download instantly. Revisit from your private history."],
            ].map(([n, t, d]) => (
              <div key={n} className="border-2 border-background bg-background p-8 text-foreground shadow-[6px_6px_0_0_var(--primary)]">
                <div className="font-display text-7xl uppercase text-primary">{n}</div>
                <h3 className="mt-4 font-display text-2xl uppercase">{t}</h3>
                <p className="mt-2 text-sm text-foreground/70">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* COUNTERS */}
      <section className="mx-auto max-w-[1400px] px-6 py-24">
        <div className="grid gap-10 border-2 border-foreground bg-secondary p-10 shadow-[8px_8px_0_0_var(--foreground)] md:grid-cols-4">
          <Counter value={2100000} suffix="+" label="Songs saved" />
          <Counter value={143000} suffix="+" label="Happy singers" />
          <Counter value={98} suffix="%" label="Satisfaction rate" />
          <Counter value={12} label="Formats supported" />
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="border-y-2 border-foreground bg-background">
        <div className="mx-auto max-w-[1400px] px-6 py-24">
          <div className="mx-auto max-w-2xl text-center">
            <span className="font-display text-xs uppercase tracking-widest text-primary">✦ REVIEWS</span>
            <h2 className="mt-3 font-display text-5xl uppercase leading-none md:text-7xl">
              LOVED BY<br /> LOUD SINGERS.
            </h2>
          </div>
          <div className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {testimonials.map((t, i) => (
              <div
                key={t.name}
                className={`border-2 border-foreground bg-card p-6 shadow-[4px_4px_0_0_var(--foreground)] ${
                  i % 2 === 0 ? "rotate-1" : "-rotate-1"
                }`}
              >
                <div className="flex gap-0.5">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star key={i} className="h-4 w-4 fill-primary text-primary" />
                  ))}
                </div>
                <p className="mt-4 text-sm text-foreground/80">"{t.quote}"</p>
                <div className="mt-6 border-t-2 border-foreground pt-4">
                  <p className="font-display text-sm uppercase">{t.name}</p>
                  <p className="font-display text-xs uppercase tracking-wider text-foreground/60">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING PREVIEW */}
      <section className="mx-auto max-w-[1400px] px-6 py-24">
        <div className="grid gap-8 md:grid-cols-2 md:items-end">
          <div>
            <span className="font-display text-xs uppercase tracking-widest text-primary">✦ PRICING</span>
            <h2 className="mt-3 font-display text-5xl uppercase leading-none md:text-7xl">
              FREE FOREVER.<br /> PRO IF YOU WANT.
            </h2>
          </div>
          <p className="max-w-md text-foreground/70">
            The free tier does everything most singers need. Pro adds bulk, priority, and
            higher-quality formats.
          </p>
        </div>

        <div className="mt-12 grid gap-8 md:grid-cols-2">
          {[
            {
              name: "FREE",
              price: "$0",
              tone: "bg-card",
              features: ["Unlimited MP3 / MP4", "URL history (device)", "Dark mode", "Basic quality", "No ads, ever"],
            },
            {
              name: "PRO",
              price: "$4",
              tone: "bg-primary text-primary-foreground",
              features: ["Everything in Free", "M4A + WAV", "Bulk profile grab", "Priority queue", "Extension bulk-mode"],
              highlight: true,
            },
          ].map((p) => (
            <div
              key={p.name}
              className={`border-2 border-foreground p-8 shadow-[8px_8px_0_0_var(--foreground)] ${p.tone}`}
            >
              <div className="flex items-baseline justify-between">
                <h3 className="font-display text-3xl uppercase">{p.name}</h3>
                <div className="font-display text-5xl uppercase">
                  {p.price}
                  <span className="text-base opacity-70">/mo</span>
                </div>
              </div>
              <ul className="mt-8 space-y-3">
                {p.features.map((f) => (
                  <li key={f} className="flex items-center gap-3 text-sm">
                    <span className={`grid h-5 w-5 place-items-center border-2 ${p.highlight ? "border-primary-foreground bg-primary-foreground text-primary" : "border-foreground bg-foreground text-background"}`}>
                      <Check className="h-3 w-3" />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                to="/pricing"
                className={`mt-10 inline-flex w-full items-center justify-center border-2 border-foreground px-6 py-4 font-display text-sm uppercase tracking-wider shadow-[4px_4px_0_0_var(--foreground)] transition hover:-translate-y-0.5 ${
                  p.highlight ? "bg-background text-foreground" : "bg-primary text-primary-foreground"
                }`}
              >
                CHOOSE {p.name} →
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* APPS */}
      <section className="border-y-2 border-foreground bg-secondary">
        <div className="mx-auto grid max-w-[1400px] gap-10 px-6 py-24 md:grid-cols-2 md:items-center">
          <div>
            <span className="font-display text-xs uppercase tracking-widest text-primary">✦ EVERYWHERE</span>
            <h2 className="mt-3 font-display text-5xl uppercase leading-none md:text-6xl">
              BROWSER.<br /> MOBILE.<br /> DESKTOP.
            </h2>
            <p className="mt-6 max-w-md text-foreground/70">
              Install the extension, drop it on your phone, or pin the PWA — SmuleGrab follows you.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/browser-extension" className="inline-flex items-center gap-2 border-2 border-foreground bg-foreground px-6 py-3.5 font-display text-xs uppercase tracking-wider text-background shadow-[4px_4px_0_0_var(--primary)] transition hover:-translate-y-0.5">
                <Chrome className="h-4 w-4" /> GET EXTENSION
              </Link>
              <Link to="/mobile-app" className="inline-flex items-center gap-2 border-2 border-foreground bg-background px-6 py-3.5 font-display text-xs uppercase tracking-wider shadow-[4px_4px_0_0_var(--foreground)] transition hover:-translate-y-0.5">
                <Smartphone className="h-4 w-4" /> INSTALL PWA
              </Link>
            </div>
          </div>
          <div className="relative">
            {[
              { l: "CHROME", t: "-rotate-3", pos: "top-0 left-4" },
              { l: "FIREFOX", t: "rotate-2", pos: "top-8 right-2" },
              { l: "EDGE", t: "-rotate-1", pos: "top-32 left-16" },
              { l: "iOS", t: "rotate-3", pos: "top-40 right-8" },
              { l: "ANDROID", t: "-rotate-2", pos: "top-60 left-6" },
              { l: "MACOS", t: "rotate-1", pos: "top-64 right-12" },
            ].map((b) => (
              <div key={b.l} className={`absolute ${b.pos} ${b.t} border-2 border-foreground bg-background px-4 py-3 font-display text-sm uppercase shadow-[4px_4px_0_0_var(--foreground)]`}>
                {b.l}
              </div>
            ))}
            <div className="h-96" />
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-6 py-24">
        <div className="text-center">
          <span className="font-display text-xs uppercase tracking-widest text-primary">✦ FAQ</span>
          <h2 className="mt-3 font-display text-5xl uppercase leading-none md:text-7xl">
            QUICK<br /> ANSWERS.
          </h2>
        </div>
        <div className="mt-16 space-y-4">
          {faqs.map(([q, a], i) => {
            const isOpen = openFaq === i;
            return (
              <div key={q} className="border-2 border-foreground bg-card shadow-[4px_4px_0_0_var(--foreground)]">
                <button
                  onClick={() => setOpenFaq(isOpen ? null : i)}
                  className="flex w-full items-center justify-between gap-4 p-5 text-left"
                >
                  <span className="font-display text-base uppercase md:text-lg">{q}</span>
                  <span className="grid h-8 w-8 shrink-0 place-items-center border-2 border-foreground bg-primary text-primary-foreground">
                    {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  </span>
                </button>
                {isOpen && <p className="border-t-2 border-foreground p-5 text-sm text-foreground/80">{a}</p>}
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-[1400px] px-6 pb-24">
        <div className="relative border-2 border-foreground bg-primary p-10 text-primary-foreground shadow-[10px_10px_0_0_var(--foreground)] md:p-16">
          <div className="grid gap-8 md:grid-cols-[2fr_1fr] md:items-center">
            <div>
              <h2 className="font-display text-4xl uppercase leading-none md:text-6xl">
                READY TO<br /> GRAB IT?
              </h2>
              <p className="mt-6 max-w-lg text-primary-foreground/90">
                Paste your first Smule link. Get a preview in two seconds. Save it forever.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <Link to="/download" className="inline-flex items-center justify-center gap-2 border-2 border-foreground bg-background px-7 py-4 font-display text-sm uppercase tracking-wider text-foreground shadow-[4px_4px_0_0_var(--foreground)] transition hover:-translate-y-0.5">
                START DOWNLOADING →
              </Link>
              <Link to="/pricing" className="inline-flex items-center justify-center border-2 border-primary-foreground bg-transparent px-7 py-4 font-display text-sm uppercase tracking-wider hover:bg-primary-foreground hover:text-primary">
                SEE PRICING
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
