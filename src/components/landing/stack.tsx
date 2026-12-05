"use client";

import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";

const GROUPS: { label: string; items: string[] }[] = [
  { label: "Frontend", items: ["Next.js 15 (App Router)", "React 19", "TypeScript", "Tailwind CSS v4", "shadcn/ui", "Framer Motion"] },
  { label: "State & data flow", items: ["TanStack Query (async/server state)", "Zustand (client/UI state)"] },
  { label: "APIs", items: ["REST — /api/ask", "GraphQL — /api/graphql (graphql-yoga)"] },
  { label: "Agent layer", items: ["Strands Agents SDK", "Google Gemini", "Zod structured output"] },
  { label: "Voice (playback)", items: ["Gemini native TTS (gemini-2.5-flash-preview-tts)"] },
  { label: "Voice (live, two-way)", items: ["LiveKit Agents (Python)", "LiveKit Cloud", "LiveKit Inference"] },
  { label: "Data source", items: ["openFDA Drug Label API"] },
  { label: "Quality", items: ["Jest + React Testing Library", "Cypress", "GitHub Actions CI", "LiveKit simulations"] },
];

export function Stack() {
  return (
    <section id="stack" className="mx-auto max-w-6xl px-6 py-24">
      <motion.h2
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="mb-10 text-3xl font-semibold tracking-tight"
      >
        What&apos;s actually under the hood
      </motion.h2>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {GROUPS.map((group, i) => (
          <motion.div
            key={group.label}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.05 }}
            className="rounded-xl border border-border/50 bg-card/40 p-5"
          >
            <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {group.label}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {group.items.map((item) => (
                <Badge key={item} variant="secondary" className="text-[11px]">
                  {item}
                </Badge>
              ))}
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
