import { createFileRoute } from "@tanstack/react-router";
import { Downloader } from "../components/site/Downloader";
import { PageHeader } from "../components/site/PageHeader";

export const Route = createFileRoute("/download")({
  head: () => ({
    meta: [
      { title: "Download — Smule Downloader" },
      { name: "description", content: "Paste any Smule link and save it as MP3 or MP4 instantly." },
      { property: "og:title", content: "Download — Smule Downloader" },
      { property: "og:description", content: "Paste a Smule link and save it as MP3 or MP4." },
      { property: "og:url", content: "/download" },
    ],
    links: [{ rel: "canonical", href: "/download" }],
  }),
  component: DownloadPage,
});

function DownloadPage() {
  return (
    <>
      <PageHeader
        eyebrow="The main event"
        title="Your Smule downloader."
        description="Paste a link, pick a format, and save. It really is that simple."
      />
      <section className="mx-auto max-w-5xl px-6 py-16">
        <Downloader />
      </section>
    </>
  );
}
