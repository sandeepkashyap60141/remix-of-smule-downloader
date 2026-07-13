import { Link } from "@tanstack/react-router";
import { Menu, Shuffle, X } from "lucide-react";
import { useState } from "react";

const nav = [
  { to: "/download", label: "DOWNLOADER" },
  { to: "/audio-downloader", label: "AUDIO" },
  { to: "/video-downloader", label: "VIDEO" },
  { to: "/pricing", label: "PRICING" },
  { to: "/help-center", label: "HELP" },
  { to: "/about", label: "ABOUT" },
];

export function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b-2 border-foreground bg-background">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-6 px-6 py-4">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center border-2 border-foreground bg-foreground text-primary shadow-[3px_3px_0_0_var(--primary)]">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="square">
              <path d="M12 4 V18 M6 12 L12 19 L18 12" />
            </svg>
          </span>
          <span className="font-display text-xl uppercase tracking-tight md:text-2xl">
            SMULE<span className="text-primary">.</span>GRAB
          </span>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="font-display text-xs uppercase tracking-wider text-foreground transition hover:text-primary"
              activeProps={{ className: "text-primary" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            to="/download"
            className="hidden items-center gap-2 border-2 border-foreground bg-primary px-5 py-2.5 font-display text-xs uppercase tracking-wider text-primary-foreground shadow-[4px_4px_0_0_var(--foreground)] transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_var(--foreground)] md:inline-flex"
          >
            <Shuffle className="h-4 w-4" /> Try free
          </Link>
          <button
            onClick={() => setOpen((v) => !v)}
            aria-label="Menu"
            className="grid h-11 w-11 place-items-center border-2 border-foreground bg-background lg:hidden"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>
      {open && (
        <div className="border-t-2 border-foreground bg-background lg:hidden">
          <div className="mx-auto flex max-w-[1400px] flex-col px-6 py-4">
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                onClick={() => setOpen(false)}
                className="border-b border-foreground/20 py-3 font-display text-sm uppercase tracking-wider"
              >
                {n.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
