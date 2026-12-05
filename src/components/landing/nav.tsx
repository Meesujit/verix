"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ShieldCheck, ExternalLink, HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/landing/theme-toggle";

const TABS = [
  { href: "/ask", label: "Ask" },
  { href: "/talk", label: "Talk" },
  { href: "/label-explorer", label: "Label Explorer" },
] as const;

export function Nav() {
  const pathname = usePathname();
  const [helpOpen, setHelpOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        setScrolled(window.scrollY > 8);
        ticking = false;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 transition-[padding] duration-200 ease-out",
        scrolled ? "px-4 pt-6 sm:px-6" : "px-0 pt-0"
      )}
    >
      <div
        className={cn(
          // `backdrop-blur-2xl` stays mounted in both states — toggling the filter itself on and
          // off (rather than just its background color) forces the browser to create/destroy a
          // compositing layer mid-transition, which read as lag/stutter. Keeping it constant and
          // animating only color/radius/padding/shadow keeps every frame cheap (paint, not layout).
          "mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-y-2 border border-transparent backdrop-blur-2xl transition-[background-color,border-color,border-radius,box-shadow,padding] duration-200 ease-out",
          scrolled
            ? "rounded-full border-border bg-card/70 px-4 py-2.5 shadow-[0_8px_30px_rgba(0,0,0,0.25)] sm:px-6 sm:py-3"
            : "rounded-none bg-transparent px-4 py-4 shadow-none sm:px-6"
        )}
      >
        <Link href="/" className="flex items-center gap-2.5 rounded-full">
          <Image src="/logo-mark.svg" alt="" width={28} height={28} className="size-7" />
          <span className="font-heading text-lg font-semibold tracking-[-0.02em] text-foreground">
            Verix
          </span>
          <span className="hidden items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-medium text-primary sm:flex">
            <ShieldCheck className="size-3.5" />
            FDA-grounded
          </span>
        </Link>

        <nav className="order-3 flex w-full items-center gap-1 rounded-full border border-border/70 bg-secondary/40 p-1 sm:order-none sm:w-auto">
          {TABS.map((tab) => {
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  "flex-1 rounded-full px-4 py-1.5 text-center text-sm font-medium transition sm:flex-none",
                  active
                    ? "border border-primary/40 bg-card text-foreground"
                    : "border border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>

        <div className="relative flex items-center gap-2">
          <a
            href="https://github.com/Meesujit/verix"
            target="_blank"
            rel="noreferrer"
            className="hidden items-center gap-1.5 rounded-full border border-border bg-secondary/60 px-4 py-1.5 text-sm text-foreground/90 transition hover:border-primary/40 md:flex"
          >
            Portfolio Demo
            <ExternalLink className="size-3.5" />
          </a>
          <button
            type="button"
            onClick={() => setHelpOpen((v) => !v)}
            aria-label="Help and safety information"
            title="Help and safety information"
            className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-secondary/60 text-foreground/80 transition hover:border-primary/40 hover:text-foreground"
          >
            <HelpCircle className="size-3.5" />
          </button>
          <ThemeToggle />

          {helpOpen && (
            <div className="absolute top-full right-0 mt-3 w-72 rounded-2xl border border-border bg-card p-4 text-sm shadow-xl">
              <p className="font-heading font-semibold text-foreground">Verix is a portfolio demo</p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Every answer is grounded in the real FDA Drug Label API. It flags when a question
                needs a licensed clinician instead of inventing a personal recommendation. Not an
                FDA-approved medical product — not for clinical use.
              </p>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
