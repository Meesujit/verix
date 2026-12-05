"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  // Server and first client render always assume dark (matches the hardcoded `dark` class on
  // <html> in layout.tsx); the effect below syncs to the real DOM state right after mount, which
  // reflects whatever the blocking init script in layout.tsx already decided from localStorage.
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing from the DOM, an external system, not React state
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle() {
    const next = !isDark;
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("verix-theme", next ? "dark" : "light");
    setIsDark(next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-secondary/60 text-foreground/80 transition hover:border-primary/40 hover:text-foreground"
    >
      {isDark ? <Moon className="size-3.5" /> : <Sun className="size-3.5" />}
    </button>
  );
}
