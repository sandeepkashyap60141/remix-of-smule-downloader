import { Link } from "@tanstack/react-router";
import { Twitter, Github, Youtube, Instagram } from "lucide-react";
import { LogoMark } from "./LogoMark";


const cols = [
  {
    title: "PRODUCT",
    links: [
      { to: "/download", label: "Downloader" },
      { to: "/audio-downloader", label: "Audio" },
      { to: "/video-downloader", label: "Video" },
      { to: "/profile-downloader", label: "Profile" },
      { to: "/browser-extension", label: "Extension" },
      { to: "/mobile-app", label: "Mobile app" },
    ],
  },
  {
    title: "COMPANY",
    links: [
      { to: "/about", label: "About" },
      { to: "/pricing", label: "Pricing" },
      { to: "/reviews", label: "Reviews" },
      { to: "/changelog", label: "Changelog" },
      { to: "/contact", label: "Contact" },
    ],
  },
  {
    title: "SUPPORT",
    links: [
      { to: "/help-center", label: "Help center" },
      { to: "/faq", label: "FAQ" },
      { to: "/contact", label: "Contact us" },
    ],
  },
] as const;

export function Footer() {
  return (
    <footer className="mt-24 border-t-2 border-foreground bg-foreground text-background">
      {/* marquee */}
      <div className="overflow-hidden border-b-2 border-background/20 py-4">
        <div className="flex whitespace-nowrap font-display text-2xl uppercase [animation:scroll_40s_linear_infinite] md:text-4xl">
          {Array.from({ length: 6 }).map((_, i) => (
            <span key={i} className="mx-6 flex items-center gap-6">
              SMULE.GRAB <span className="text-primary">✦</span>
              PASTE <span className="text-primary">✦</span>
              PICK <span className="text-primary">✦</span>
              SAVE <span className="text-primary">✦</span>
              REPEAT <span className="text-primary">✦</span>
            </span>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-[1400px] px-6 py-16">
        <div className="grid gap-12 md:grid-cols-5">
          <div className="md:col-span-2">
            <Link to="/" className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center border-2 border-background bg-primary text-background shadow-[3px_3px_0_0_var(--background)]">
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="square">
                  <path d="M12 4 V18 M6 12 L12 19 L18 12" />
                </svg>
              </span>
              <span className="font-display text-3xl uppercase">
                SMULE<span className="text-primary">.</span>GRAB
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm text-background/70">
              The fastest way to save your Smule performances. Paste a link. Pick a format. Done.
            </p>
            <div className="mt-6 flex gap-3">
              {[Twitter, Instagram, Youtube, Github].map((I, i) => (
                <a
                  key={i}
                  href="#"
                  className="grid h-11 w-11 place-items-center border-2 border-background bg-transparent transition hover:bg-primary hover:text-primary-foreground"
                  aria-label="Social link"
                >
                  <I className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>
          {cols.map((c) => (
            <div key={c.title}>
              <h4 className="font-display text-sm uppercase tracking-wider text-primary">{c.title}</h4>
              <ul className="mt-4 space-y-3 text-sm">
                {c.links.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to} className="text-background/80 transition hover:text-primary">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t-2 border-background/20 pt-8 text-xs text-background/60 md:flex-row">
          <p>© {new Date().getFullYear()} SMULE.GRAB — NOT AFFILIATED WITH SMULE INC.</p>
          <p>MADE FOR THE KARAOKE COMMUNITY</p>
        </div>
      </div>
      <style>{`@keyframes scroll { from { transform: translateX(0) } to { transform: translateX(-50%) } }`}</style>
    </footer>
  );
}
