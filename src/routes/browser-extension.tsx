import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "../components/site/PageHeader";
import { Chrome, Download, Package, Play, MousePointerClick } from "lucide-react";
import extensionZip from "../assets/smule-downloader-extension.zip.asset.json";

export const Route = createFileRoute("/browser-extension")({
  head: () => ({
    meta: [
      { title: "Smule Downloader Chrome Extension — MP3 & MP4" },
      { name: "description", content: "Free Chrome extension that grabs the direct MP3 and MP4 CDN link from any Smule performance you're watching." },
      { property: "og:title", content: "Smule Downloader Chrome Extension" },
      { property: "og:description", content: "Save Smule songs and videos as MP3/MP4 with one click, straight from Smule's CDN." },
      { property: "og:url", content: "/browser-extension" },
    ],
    links: [{ rel: "canonical", href: "/browser-extension" }],
  }),
  component: ExtPage,
});

function download() {
  fetch("/smule-downloader-extension.zip")
    .then((res) => {
      if (!res.ok) throw new Error(`Download failed: ${res.status}`);
      return res.blob();
    })
    .then((blob) => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "smule-downloader-extension.zip";
      a.click();
      URL.revokeObjectURL(a.href);
    })
    .catch((err) => alert(err.message));
}

function ExtPage() {
  return (
    <>
      <PageHeader
        eyebrow="Browser extension"
        title="Save from Smule.com in a click."
        description="A tiny Chrome extension that watches for Smule's own CDN URLs while you play a performance — then hands you a one-click MP3 or MP4 download."
      />
      <section className="mx-auto max-w-4xl px-6 pb-24">
        <div className="border-2 border-foreground bg-card p-6 shadow-[8px_8px_0_0_var(--foreground)] md:p-8">
          <div className="flex flex-col items-center gap-4 text-center">
            <Package className="h-12 w-12 text-primary" />
            <h2 className="font-display text-2xl uppercase tracking-wide md:text-3xl">Smule Downloader v1.0.0</h2>
            <p className="max-w-xl text-sm text-foreground/70">
              Works in Chrome, Edge, Brave, Arc and any Chromium browser. Unpacked install — no store review needed.
            </p>
            <button
              onClick={download}
              className="inline-flex items-center gap-2 border-2 border-foreground bg-primary px-6 py-3 font-display text-xs uppercase tracking-wider text-primary-foreground shadow-[4px_4px_0_0_var(--foreground)] transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_var(--foreground)]"
            >
              <Download className="h-4 w-4" /> Download .zip
            </button>
          </div>
        </div>

        <div className="mt-12 border-2 border-foreground bg-card p-8">
          <h2 className="font-display text-2xl font-bold uppercase">Install in 60 seconds</h2>
          <ol className="mt-6 space-y-4 text-sm">
            {[
              "Download and unzip the file above.",
              "Open chrome://extensions in your browser.",
              "Turn on Developer mode (top-right toggle).",
              "Click Load unpacked and pick the unzipped folder.",
              "Open any smule.com/recording/... page and press play.",
              "Click the Smule Downloader icon — hit MP3 or MP4 to save.",
            ].map((s, i) => (
              <li key={s} className="flex gap-4">
                <span className="grid h-7 w-7 shrink-0 place-items-center border-2 border-foreground bg-primary text-xs font-bold text-primary-foreground">
                  {i + 1}
                </span>
                {s}
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            { i: Chrome, t: "Chromium browsers", d: "Chrome, Edge, Brave, Arc, Opera." },
            { i: Play, t: "Auto-detect on play", d: "Watches network for Smule CDN media URLs." },
            { i: MousePointerClick, t: "One-click save", d: "MP3 for audio, MP4 for video — original quality." },
          ].map(({ i: I, t, d }) => (
            <div key={t} className="border-2 border-foreground bg-card p-5">
              <I className="h-6 w-6 text-primary" />
              <h3 className="mt-3 font-display text-base uppercase">{t}</h3>
              <p className="mt-1 text-sm text-foreground/70">{d}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
