"use client";

import { motion } from "framer-motion";
import { Database, Brain, ShieldHalf } from "lucide-react";

const LAYERS = [
  {
    icon: Database,
    title: "Tool-forced retrieval",
    body:
      "The agent cannot answer a drug question from memory. A Strands tool call to the openFDA label API runs first, every time, and the model only sees what that call actually returned.",
  },
  {
    icon: Brain,
    title: "Structured output, not free text",
    body:
      "Gemini (via @strands-agents/sdk's GoogleModel) returns a Zod-validated object — answer, safety flag, and citations tied to specific label sections — so the UI never has to regex an essay apart.",
  },
  {
    icon: ShieldHalf,
    title: "Escalation over improvisation",
    body:
      "Personal dosing, emergency symptoms, and pregnancy-specific risk get flagged to see a clinician instead of an invented answer. The audit trail keeps every question, source, and verdict.",
  },
];

export function Architecture() {
  return (
    <section id="architecture" className="mx-auto max-w-6xl px-6 py-24">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="mb-12 max-w-xl"
      >
        <h2 className="text-3xl font-semibold tracking-tight">Three layers, same shape as the real thing</h2>
        <p className="mt-3 text-muted-foreground">
          Pharma AI copilots pitch themselves on Voice → Context → Control. Verix
          implements both a text agent and a live, real-time voice agent over LiveKit — different
          runtimes, but the same grounding → reasoning → guardrails shape underneath either one.
        </p>
      </motion.div>

      <div className="relative grid gap-10 md:grid-cols-3 md:gap-8">
        <div
          aria-hidden
          className="absolute top-6 right-0 left-0 hidden h-px bg-gradient-to-r from-transparent via-border to-transparent md:block"
        />
        {LAYERS.map((layer, i) => (
          <motion.div
            key={layer.title}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
            className="relative flex flex-col gap-3"
          >
            <div className="flex size-12 items-center justify-center rounded-full border border-border/60 bg-background">
              <layer.icon className="size-5 text-primary" />
            </div>
            <h3 className="text-lg font-medium">{layer.title}</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">{layer.body}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
