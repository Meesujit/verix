"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Mic, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import { WaveMesh } from "@/components/landing/wave-mesh";

const ORB_STATES = ["idle", "listening", "thinking", "speaking"] as const;

/** Ambient hero orb — decorative on the landing page (no live session is open here), always
 * "idle". `/talk` drives the real connected version of this same visual with real state. */
function HeroOrb() {
  return (
    <div className="flex flex-col items-center gap-4">
      <div
        className="relative flex size-[208px] shrink-0 items-center justify-center overflow-hidden rounded-full border border-primary/45 shadow-[0_0_60px_rgba(45,212,191,0.22),0_0_110px_rgba(139,92,246,0.18)]"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(56,189,248,0.22), rgba(45,212,191,0.12) 35%, rgba(15,22,41,0.85) 60%, rgba(139,92,246,0.18) 100%)",
        }}
      >
        <div className="absolute inset-x-[-10%] top-1/2 h-16 -translate-y-1/2 overflow-hidden">
          <WaveMesh
            className="h-full w-full"
            strandCount={26}
            width={400}
            height={160}
            amplitude={30}
            baseFrequency={2}
            speed="fast"
          />
        </div>
        <div className="orb-glow-pulse pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_0_36px_1px_rgba(56,189,248,0.28)]" />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {ORB_STATES.map((s) => (
          <span
            key={s}
            className={cn(
              "rounded-full border px-3 py-1 font-mono text-[11px] tracking-[0.08em] uppercase",
              s === "idle"
                ? "border-primary/50 bg-primary/15 text-primary"
                : "border-border bg-secondary/40 text-muted-foreground"
            )}
          >
            {s}
          </span>
        ))}
        <span className="basis-full" />
        <span className="rounded-full border border-border bg-secondary/40 px-3 py-1 font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">
          offline
        </span>
      </div>
    </div>
  );
}

function ModeTether({ side }: { side: "left" | "right" }) {
  return (
    <svg
      className={cn(
        "pointer-events-none absolute top-1/2 hidden h-6 w-24 -translate-y-1/2 lg:block",
        side === "left" ? "left-full" : "right-full"
      )}
      viewBox="0 0 96 24"
      fill="none"
      aria-hidden
    >
      <path
        d={side === "left" ? "M0 12 Q 24 0, 48 12 T 96 12" : "M96 12 Q 72 0, 48 12 T 0 12"}
        stroke="url(#modeTetherGradient)"
        strokeWidth="1.5"
        strokeDasharray="6 6"
        className="tether-flow"
      />
      <defs>
        <linearGradient id="modeTetherGradient" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.1" />
          <stop offset="50%" stopColor="#2dd4bf" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.1" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-glow-field">
      <div className="absolute inset-x-[-20%] top-16 h-[380px] opacity-45 [mask-image:radial-gradient(ellipse_55%_60%_at_50%_40%,black,transparent)]">
        <WaveMesh
          className="h-full w-full"
          strandCount={40}
          width={1400}
          height={380}
          amplitude={70}
          baseFrequency={1}
          strokeWidth={1}
          speed="slow"
        />
      </div>
      <div className="relative mx-auto flex max-w-6xl flex-col items-center px-6 pt-20 pb-12">
        <motion.span
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="font-mono text-[11px] font-medium tracking-[0.22em] text-muted-foreground uppercase"
        >
          Drug Information Agent
        </motion.span>

        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.05 }}
          className="font-heading mt-4 text-5xl font-bold tracking-[-0.02em] text-foreground sm:text-6xl"
        >
          Ask. Talk. <span className="text-primary">Verify.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="mt-4 max-w-2xl text-center text-base text-muted-foreground"
        >
          A voice and text AI agent for FDA-approved drug information — with real label citations,
          live conversation, and clear clinical handoffs.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.25 }}
          className="mt-12 grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-[1fr_auto_1fr]"
        >
          <div className="relative flex justify-center lg:justify-end">
            <ModeTether side="left" />
            <Link
              href="/talk"
              className="flex w-full max-w-[320px] items-center gap-4 rounded-3xl border border-border bg-card/75 p-4 backdrop-blur-xl transition hover:border-primary/40"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-primary/50 bg-primary/15">
                <Mic className="size-[18px] text-primary" />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="font-medium text-foreground">Talk to Verix</span>
                <span className="text-sm text-muted-foreground">A real-time voice conversation</span>
                <span className="mt-1 font-mono text-[11px] tracking-[0.08em] text-primary">
                  Start talking →
                </span>
              </span>
            </Link>
          </div>

          <div className="flex justify-center">
            <HeroOrb />
          </div>

          <div className="relative flex justify-center lg:justify-start">
            <ModeTether side="right" />
            <Link
              href="/ask"
              className="flex w-full max-w-[320px] items-center gap-4 rounded-3xl border border-border bg-card/75 p-4 backdrop-blur-xl transition hover:border-primary/40"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-secondary">
                <MessageSquare className="size-[18px] text-foreground/80" />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="font-medium text-foreground">Ask a question</span>
                <span className="text-sm text-muted-foreground">Get a grounded, cited answer</span>
                <span className="mt-1 font-mono text-[11px] tracking-[0.08em] text-accent">
                  Open text agent →
                </span>
              </span>
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
