import { createFileRoute } from "@tanstack/react-router";
import { User, Archive } from "lucide-react";
import { Downloader } from "../components/site/Downloader";
import { PageHeader } from "../components/site/PageHeader";

export const Route = createFileRoute("/profile-downloader")({
  head: () => ({
    meta: [
      { title: "Smule Profile Downloader — Bulk archive | SmuleGrab" },
      { name: "description", content: "Archive an entire Smule profile's public performances in a single batch." },
      { property: "og:title", content: "Smule Profile Downloader — SmuleGrab" },
      { property: "og:description", content: "Bulk archive a Smule profile's public catalog." },
      { property: "og:url", content: "/profile-downloader" },
    ],
    links: [{ rel: "canonical", href: "/profile-downloader" }],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  return (
    <>
      <PageHeader
        eyebrow="Profile downloader"
        title="Archive a full profile."
        description="Save every public performance from a Smule profile in one go. Available on the Pro plan."
      />
      <section className="mx-auto max-w-5xl px-6 py-16">
        <Downloader />
        <div className="mt-16 grid gap-6 md:grid-cols-2">
          {[
            { i: User, t: "Public profiles", d: "Paste a smule.com/{user} URL to fetch every visible track." },
            { i: Archive, t: "Zipped export", d: "Get everything as a single ZIP with folders per year." },
          ].map(({ i: I, t, d }) => (
            <div key={t} className="glass rounded-3xl p-6">
              <I className="h-6 w-6 text-primary" />
              <h3 className="mt-4 font-display text-xl font-semibold">{t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
