import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "../components/site/PageHeader";
import { Check } from "lucide-react";

const tiers: { name: string; price: string; tag: string; features: string[]; cta: string; to: "/" | "/contact"; hash?: string; glow: boolean }[] = [
  {
    name: "Free",
    price: "$0",
    tag: "Forever",
    features: ["Unlimited previews", "Audio direct from Smule CDN", "Video direct from Smule CDN", "Private local history", "Dark mode", "PWA install"],
    cta: "Start free",
    to: "/",
    hash: "downloader",
    glow: false,
  },
  {
    name: "Pro",
    price: "$4",
    tag: "per month",
    features: ["Everything in Free", "Bulk profile downloads", "WAV & M4A exports", "History export (JSON/CSV)", "Priority queue", "Priority support"],
    cta: "Go Pro",
    to: "/",
    hash: "downloader",
    glow: true,
  },
  {
    name: "Studio",
    price: "$12",
    tag: "per month",
    features: ["Everything in Pro", "Team seats (up to 5)", "Shared library", "API access (soon)", "Custom branding", "Dedicated support"],
    cta: "Contact sales",
    to: "/contact",
    glow: false,
  },
];

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — Smule Downloader" },
      { name: "description", content: "Simple pricing. Free forever, or upgrade for bulk downloads and studio-grade formats." },
      { property: "og:title", content: "Pricing — Smule Downloader" },
      { property: "og:description", content: "Free forever. Pro for bulk downloads and pro formats." },
      { property: "og:url", content: "/pricing" },
    ],
    links: [{ rel: "canonical", href: "/pricing" }],
  }),
  component: PricingPage,
});

function PricingPage() {
  return (
    <>
      <PageHeader eyebrow="Pricing" title="Simple, honest pricing." description="Cancel anytime. 14-day refund on paid plans." />
      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="grid gap-6 md:grid-cols-3">
          {tiers.map((t) => (
            <div key={t.name} className={`relative flex flex-col rounded-3xl p-8 ${t.glow ? "bg-gradient-brand text-primary-foreground soft-shadow" : "border border-border bg-card"}`}>
              <p className={`text-xs font-semibold uppercase tracking-widest ${t.glow ? "opacity-80" : "text-primary"}`}>{t.name}</p>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="font-display text-5xl font-bold">{t.price}</span>
                <span className={t.glow ? "opacity-70" : "text-muted-foreground"}>/{t.tag.includes("month") ? "mo" : "ever"}</span>
              </div>
              <ul className="mt-6 flex-1 space-y-2 text-sm">
                {t.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0" /> {f}
                  </li>
                ))}
              </ul>
              <Link to={t.to} hash={t.hash} className={`mt-8 inline-flex w-full items-center justify-center rounded-full px-5 py-3 text-sm font-semibold ${t.glow ? "bg-white text-plum" : "bg-foreground text-background"}`}>
                {t.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
