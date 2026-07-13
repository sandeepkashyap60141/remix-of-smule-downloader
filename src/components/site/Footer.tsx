import { Link } from "@tanstack/react-router";
import { Download, Twitter, Github, Youtube, Instagram } from "lucide-react";

const cols = [
  {
    title: "Product",
    links: [
      { to: "/download", label: "Downloader" },
      { to: "/audio-downloader", label: "Audio downloader" },
      { to: "/video-downloader", label: "Video downloader" },
      { to: "/profile-downloader", label: "Profile downloader" },
      { to: "/browser-extension", label: "Browser extension" },
      { to: "/mobile-app", label: "Mobile app" },
    ],
  },
  {
    title: "Company",
    links: [
      { to: "/about", label: "About" },
      { to: "/pricing", label: "Pricing" },
      { to: "/reviews", label: "Reviews" },
      { to: "/changelog", label: "Changelog" },
      { to: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Support",
    links: [
      { to: "/help-center", label: "Help center" },
      { to: "/faq", label: "FAQ" },
      { to: "/contact", label: "Contact us" },
    ],
  },
] as const;

export function Footer() {
  return (
    <footer className="mt-24 border-t border-border bg-muted/40">
      <div className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid gap-12 md:grid-cols-5">
          <div className="md:col-span-2">
            <Link to="/" className="flex items-center gap-2 font-display text-xl font-bold">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-brand text-primary-foreground">
                <Download className="h-4 w-4" />
              </span>
              SmuleGrab
            </Link>
            <p className="mt-4 max-w-sm text-sm text-muted-foreground">
              The fastest way to save your Smule performances. Beautifully crafted, private,
              and free to try.
            </p>
            <div className="mt-6 flex gap-3">
              {[Twitter, Instagram, Youtube, Github].map((I, i) => (
                <a
                  key={i}
                  href="#"
                  className="grid h-10 w-10 place-items-center rounded-full border border-border text-muted-foreground transition hover:bg-accent hover:text-foreground"
                  aria-label="Social link"
                >
                  <I className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>
          {cols.map((c) => (
            <div key={c.title}>
              <h4 className="text-sm font-semibold">{c.title}</h4>
              <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
                {c.links.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to} className="transition hover:text-foreground">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border pt-8 text-xs text-muted-foreground md:flex-row">
          <p>© {new Date().getFullYear()} SmuleGrab. Not affiliated with Smule Inc.</p>
          <p>Made with ♥ for the karaoke community.</p>
        </div>
      </div>
    </footer>
  );
}
