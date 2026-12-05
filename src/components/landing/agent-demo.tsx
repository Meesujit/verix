"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  Loader2,
  Sparkles,
  BookOpenText,
  RotateCw,
  Mic,
  Send,
  FileWarning,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useVerixStore, type AuditEntry } from "@/lib/store";
import type { VerixAnswer } from "@/lib/agent";
import { RawLabelExplorer } from "@/components/landing/raw-label-explorer";
import { VoiceOrb } from "@/components/landing/voice-orb";

const EXAMPLE_QUESTIONS = [
  "What are the boxed warnings for warfarin?",
  "Can I take ibuprofen with lisinopril?",
  "What's the usual adult dose of metformin?",
  "Is atorvastatin safe during pregnancy?",
];

const CITATION_ACCENT = [
  "border-primary/40 bg-primary/10 text-primary",
  "border-chart-2/40 bg-chart-2/10 text-chart-2",
  "border-chart-3/40 bg-chart-3/10 text-chart-3",
] as const;

async function askVerix(question: string): Promise<VerixAnswer & { toolCalls: { drugName: string }[] }> {
  const res = await fetch("/api/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed.");
  return data;
}

/** Matches the drug-info workspace layout: a 7/5-column split of conversation + evidence inspector. */
export function AgentDemo() {
  const [question, setQuestion] = useState("");
  const [evidenceView, setEvidenceView] = useState<"excerpts" | "raw">("excerpts");
  const { history, activeId, pushEntry, setActive } = useVerixStore();

  const mutation = useMutation({
    mutationFn: askVerix,
    onSuccess: (data, question) => {
      const entry: AuditEntry = {
        id: crypto.randomUUID(),
        question,
        answer: data,
        toolCalls: data.toolCalls,
        timestamp: Date.now(),
      };
      pushEntry(entry);
    },
  });

  const active = useMemo<AuditEntry | undefined>(() => {
    if (mutation.isPending) return undefined;
    return history.find((h) => h.id === activeId) ?? history[0];
  }, [history, activeId, mutation.isPending]);

  function submit(q: string) {
    if (!q.trim() || mutation.isPending) return;
    mutation.mutate(q.trim());
  }

  // One-time auto-submit for a question handed off from the landing page's composer
  // (`/ask?q=...`) — guarded by a ref so client-side re-renders never resubmit it.
  const searchParams = useSearchParams();
  const autoSubmitted = useRef(false);
  useEffect(() => {
    const q = searchParams.get("q");
    if (q && !autoSubmitted.current) {
      autoSubmitted.current = true;
      submit(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      <div className="flex flex-col gap-4 lg:col-span-7">
        {history.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto rounded-2xl border border-border bg-card/65 p-2.5 backdrop-blur-xl">
            {history.map((entry) => (
              <button
                key={entry.id}
                onClick={() => setActive(entry.id)}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1 text-xs whitespace-nowrap transition",
                  entry.id === activeId
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                {entry.question.length > 42 ? `${entry.question.slice(0, 42)}…` : entry.question}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {EXAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => {
                submit(q);
                setQuestion("");
              }}
              className="rounded-full border border-border bg-secondary/40 px-3 py-1.5 text-xs text-secondary-foreground transition hover:border-primary/50 hover:bg-primary/10"
            >
              {q}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {mutation.isPending && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2 rounded-2xl border border-border bg-card/65 p-4 text-sm text-muted-foreground backdrop-blur-xl"
            >
              <Loader2 className="size-4 animate-spin text-primary" />
              Looking up the FDA label and reasoning over it…
            </motion.div>
          )}

          {mutation.isError && !mutation.isPending && (
            <motion.div
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
              <div className="flex flex-1 flex-col gap-2">
                <p className="font-medium text-destructive">{(mutation.error as Error).message}</p>
                <p className="text-xs text-muted-foreground">
                  Verix refuses to answer drug questions from memory, so no answer was generated.
                </p>
                {mutation.variables && (
                  <button
                    onClick={() => mutation.mutate(mutation.variables)}
                    className="flex w-fit items-center gap-1.5 rounded-full border border-destructive/40 px-3 py-1.5 text-xs text-destructive transition hover:bg-destructive/10"
                  >
                    <RotateCw className="size-3.5" />
                    Retry
                  </button>
                )}
              </div>
            </motion.div>
          )}

          {active && !mutation.isPending && (
            <motion.div
              key={active.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col gap-4"
            >
              <div className="flex justify-end">
                <div className="max-w-[85%] rounded-3xl border border-primary/40 bg-primary/10 px-5 py-3.5 text-foreground">
                  {active.question}
                </div>
              </div>

              {active.answer.safetyFlag === "escalate" && (
                <div className="flex flex-col items-start gap-1 rounded-2xl border border-chart-4/40 bg-[rgba(69,43,0,0.3)] p-5">
                  <div className="flex items-center gap-2">
                    <FileWarning className="size-5 text-chart-4" />
                    <p className="font-heading font-semibold text-chart-4">Clinician review required</p>
                  </div>
                  <p className="text-sm text-foreground/90">
                    Verix flagged this question as needing a licensed clinician rather than a
                    personalized recommendation — see the answer below for why.
                  </p>
                </div>
              )}

              <div className="flex flex-col gap-4 rounded-3xl border border-border bg-card/75 p-6 backdrop-blur-xl">
                <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full bg-primary" />
                    <p className="font-heading font-semibold">Verix Answer</p>
                  </div>
                  {active.answer.citations.length > 0 && (
                    <p className="font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">
                      {active.answer.citations.length} label citation
                      {active.answer.citations.length === 1 ? "" : "s"} verified
                    </p>
                  )}
                </div>

                <div className="flex items-start gap-4">
                  <VoiceOrb text={active.answer.answer} answerId={active.id} className="shrink-0" />
                  <p className="max-w-[68ch] text-base leading-relaxed">
                    {active.answer.answer}
                    {active.answer.citations.map((_, i) => (
                      <sup key={i} className="ml-1 inline-block">
                        <span className="rounded-full border border-primary/50 bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] text-primary">
                          [{i + 1}]
                        </span>
                      </sup>
                    ))}
                  </p>
                </div>
              </div>

              {active.toolCalls.length > 0 && (
                <RawLabelExplorer drugName={active.toolCalls[0].drugName} />
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(question);
            setQuestion("");
          }}
          className="flex items-center gap-2 rounded-3xl border border-border bg-card/80 p-2.5 backdrop-blur-xl"
        >
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a follow-up about a drug…"
            className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted-foreground"
          />
          <button
            type="button"
            title="Switch to voice conversation — Talk tab"
            className="flex size-10 shrink-0 items-center justify-center rounded-full border border-primary/50 text-primary transition hover:bg-primary/10"
          >
            <Mic className="size-4" />
          </button>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition hover:brightness-110 disabled:opacity-50"
          >
            <Send className="size-4" />
          </button>
        </form>
      </div>

      <aside className="flex flex-col gap-4 rounded-3xl border border-border bg-card/75 p-6 backdrop-blur-xl lg:col-span-5">
        <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
          <div className="flex items-center gap-2">
            <BookOpenText className="size-5 text-primary" />
            <p className="font-heading text-lg font-semibold">Evidence Inspector</p>
          </div>
          <div className="flex gap-1 rounded-full border border-border bg-secondary/40 p-1">
            {(["excerpts", "raw"] as const).map((v) => (
              <button
                key={v}
                onClick={() => setEvidenceView(v)}
                className={cn(
                  "rounded-full px-3 py-1 font-mono text-[11px] tracking-[0.08em] uppercase transition",
                  evidenceView === v ? "bg-secondary text-primary" : "text-muted-foreground"
                )}
              >
                {v === "excerpts" ? "Excerpts" : "Raw Label"}
              </button>
            ))}
          </div>
        </div>

        {!active && (
          <p className="text-sm text-muted-foreground">
            Ask a question — every citation backing the answer will show up here as a verbatim
            excerpt from the real FDA label.
          </p>
        )}

        {active && evidenceView === "excerpts" && (
          <div className="flex flex-col gap-3">
            {active.answer.citations.length === 0 && (
              <p className="text-sm text-muted-foreground">No citations returned for this answer.</p>
            )}
            {active.answer.citations.map((c, i) => (
              <div
                key={i}
                className={cn("rounded-2xl border p-4 text-sm", CITATION_ACCENT[i % CITATION_ACCENT.length])}
              >
                <p className="font-mono text-[11px] tracking-[0.08em] uppercase">
                  [{i + 1}] {c.drug} · {c.section}
                </p>
                <p className="mt-1.5 text-foreground">&ldquo;{c.snippet}&rdquo;</p>
              </div>
            ))}
          </div>
        )}

        {active && evidenceView === "raw" && active.toolCalls.length > 0 && (
          <RawLabelExplorer drugName={active.toolCalls[0].drugName} embedded />
        )}

        <div className="mt-auto flex items-center justify-between border-t border-border/40 pt-2.5 font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">
          <span className="flex items-center gap-1.5">
            <Sparkles className="size-3.5 text-primary" />
            Source: openFDA
          </span>
        </div>
      </aside>
    </div>
  );
}
