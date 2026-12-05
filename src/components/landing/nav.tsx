"use client";

import { Activity } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/40 bg-background/70 backdrop-blur-lg">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-2 font-semibold tracking-tight">
          <Activity className="size-5 text-primary" />
          Verix
        </div>
        <nav className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
          <a href="#architecture" className="transition hover:text-foreground">
            Architecture
          </a>
          <a href="#demo" className="transition hover:text-foreground">
            Live demo
          </a>
          <a href="#stack" className="transition hover:text-foreground">
            Stack
          </a>
        </nav>
        <a href="#demo" className={cn(buttonVariants({ size: "sm" }), "rounded-full")}>
          Try it
        </a>
      </div>
    </header>
  );
}
