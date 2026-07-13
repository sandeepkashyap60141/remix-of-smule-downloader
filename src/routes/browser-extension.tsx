import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "../components/site/PageHeader";
import { Chrome, Download } from "lucide-react";

export const Route = createFileRoute("/browser-extension")({
  head: () => ({
    meta: [
      { title: "Browser Extension — Smule Downloader" },
      { name: "description", content: "Save Smule performances directly from your browser with the Smule Downloader extension." },
      { property: "og:title", content: "Browser Extension — Smule Downloader" },
      { property: "og:description", content: "Save from Smule.com with a single click." },
      { property: "og:url", content: "/browser-extension" },
    ],
    links: [{ rel: "canonical", href: "/browser-extension" }],
  }),
  component: ExtPage,
});

function ExtPage() {
  return (
    <>
      <PageHeader eyebrow="Browser extension" title="Save from Smule.com in a click." description="Available for Chrome, Edge, and Firefox. Free forever." />
      <section className="mx-auto max-w-4xl px-6 pb-24">
        <div className="grid gap-4 md:grid-cols-3">
          {["Chrome", "Edge", "Firefox"].map((b) => (
            <div key={b} className="glass rounded-3xl p-6 text-center">
              <Chrome className="mx-auto h-10 w-10 text-primary" />
              <h3 className="mt-4 font-display text-xl font-semibold">{b}</h3>
              <p className="mt-2 text-sm text-muted-foreground">Version 1.2.0</p>
              <button className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-brand px-5 py-2.5 text-sm font-semibold text-primary-foreground">
                <Download className="h-4 w-4" /> Get for {b}
              </button>
            </div>
          ))}
        </div>
        <div className="mt-12 rounded-3xl border border-border bg-card p-8">
          <h2 className="font-display text-2xl font-bold">Install in 30 seconds</h2>
          <ol className="mt-6 space-y-4 text-sm">
            {["Click the button for your browser above.", "Confirm the install prompt.", "Visit any Smule performance page.", "Click the Smule Downloader icon in your toolbar."].map((s, i) => (
              <li key={s} className="flex gap-4">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-brand text-xs font-semibold text-primary-foreground">
                  {i + 1}
                </span>
                {s}
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
