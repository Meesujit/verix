"use client";

import { motion } from "framer-motion";
import { ArrowDown, ShieldCheck, FileText, Boxes } from "lucide-react";

const TRUST_ITEMS = [
  { icon: FileText, label: "Grounded in real FDA labels" },
  { icon: ShieldCheck, label: "Flags when to escalate to a clinician" },
  { icon: Boxes, label: "Multi-tool agent, not a prompt" },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-glow-field">
      <div className="absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,black,transparent)]" />
      <div className="relative mx-auto flex max-w-4xl flex-col items-center px-6 pt-28 pb-20 text-center">
        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-5xl font-semibold leading-[1.1] tracking-tight text-foreground sm:text-6xl"
        >
          Drug answers your agent
          <br />
          can <span className="text-primary">show its work</span> on.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="mt-6 max-w-2xl text-lg text-muted-foreground"
        >
          A small, honest take on what enterprise pharma AI copilots are actually solving: pharma
          AI that cites the real label, not its training data — and knows when to hand off to a human.
          Built with Strands Agents and a live LiveKit voice agent, grounded on the openFDA
          label API.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-10 flex flex-wrap items-center justify-center gap-6"
        >
          {TRUST_ITEMS.map(({ icon: Icon, label }) => (
            <div key={label} className="flex items-center gap-2 text-sm text-muted-foreground">
              <Icon className="size-4 text-primary" />
              {label}
            </div>
          ))}
        </motion.div>

        <motion.a
          href="#demo"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-14 flex flex-col items-center gap-1 text-xs text-muted-foreground transition hover:text-foreground"
        >
          Scroll to try it
          <ArrowDown className="size-3.5 animate-bounce" />
        </motion.a>
      </div>
    </section>
  );
}
