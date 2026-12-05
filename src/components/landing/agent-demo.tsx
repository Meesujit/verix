"use client";

import { useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  Loader2,
  Sparkles,
  History,
  BookOpenText,
  RotateCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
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

const safetyConfig = {
  none: { label: "Routine lookup", icon: ShieldCheck, className: "text-chart-3 border-chart-3/40 bg-chart-3/10" },
  caution: { label: "Caution noted", icon: AlertTriangle, className: "text-chart-4 border-chart-4/40 bg-chart-4/10" },
  escalate: {
    label: "Escalate to clinician",
    icon: ShieldAlert,
    className: "text-destructive border-destructive/40 bg-destructive/10",
  },
} as const;

export function AgentDemo() {
  const [question, setQuestion] = useState("");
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

  return (
    <div id="demo" className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
      <Card className="border-border/60 bg-card/60 backdrop-blur">
        <CardContent className="flex flex-col gap-5 p-6">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Sparkles className="size-4 text-primary" />
            Ask about any FDA-approved drug. Every answer is grounded in the real label — nothing
            is invented.
          </div>

          <div className="flex flex-wrap gap-2">
            {EXAMPLE_QUESTIONS.map((q) => (
              <button
                key={q}
                onClick={() => {
                  setQuestion(q);
                  submit(q);
                }}
                className="rounded-full border border-border/60 bg-secondary/40 px-3 py-1.5 text-xs text-secondary-foreground transition hover:border-primary/50 hover:bg-primary/10"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(question);
              setQuestion("");
            }}
            className="flex gap-2"
          >
            <Textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. What's the dosage for amoxicillin in adults?"
              className="min-h-11 resize-none bg-background/60"
              rows={1}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit(question);
                  setQuestion("");
                }
              }}
            />
            <Button type="submit" disabled={mutation.isPending} className="shrink-0">
              {mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : "Ask"}
            </Button>
          </form>

          <Separator />

          <AnimatePresence mode="wait">
            {mutation.isPending && (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-2 text-sm text-muted-foreground"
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
                className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
                <div className="flex flex-1 flex-col gap-2">
                  <p className="font-medium text-destructive">
                    {(mutation.error as Error).message}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Verix refuses to answer drug questions from memory, so no answer was
                    generated.
                  </p>
                  {mutation.variables && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-fit gap-1.5 border-destructive/40 text-destructive hover:bg-destructive/10"
                      onClick={() => mutation.mutate(mutation.variables)}
                    >
                      <RotateCw className="size-3.5" />
                      Retry
                    </Button>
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
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm text-muted-foreground">“{active.question}”</p>
                  <SafetyBadge flag={active.answer.safetyFlag} />
                </div>

                <div className="flex items-start gap-4">
                  <VoiceOrb text={active.answer.answer} answerId={active.id} className="shrink-0" />
                  <p className="max-w-[68ch] text-base leading-relaxed">{active.answer.answer}</p>
                </div>

                {active.answer.citations.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      <BookOpenText className="size-3.5" />
                      Cited from FDA label
                    </div>
                    {active.answer.citations.map((c, i) => (
                      <div
                        key={i}
                        className="rounded-lg border border-border/50 bg-muted/30 p-3 text-sm"
                      >
                        <div className="mb-1 flex items-center gap-2">
                          <Badge variant="secondary" className="text-[11px]">
                            {c.drug}
                          </Badge>
                          <span className="text-xs text-muted-foreground">{c.section}</span>
                        </div>
                        <p className="text-muted-foreground italic">“{c.snippet}”</p>
                      </div>
                    ))}
                  </div>
                )}

                {active.toolCalls.length > 0 && (
                  <RawLabelExplorer drugName={active.toolCalls[0].drugName} />
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>

      <Card className="border-border/60 bg-card/60 backdrop-blur">
        <CardContent className="flex flex-col gap-3 p-5">
          <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            <History className="size-3.5" />
            Audit trail
          </div>
          <ScrollArea className="h-[420px] pr-2">
            <div className="flex flex-col gap-2">
              {history.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Every question you ask gets logged here with its sources — enterprise pharma
                  AI copilots pitch this as “auditable by default.” This is the same idea, minus
                  the enterprise compliance tooling.
                </p>
              )}
              {history.map((entry) => (
                <button
                  key={entry.id}
                  onClick={() => setActive(entry.id)}
                  className={`rounded-lg border p-2.5 text-left text-xs transition ${
                    entry.id === activeId
                      ? "border-primary/50 bg-primary/10"
                      : "border-border/40 bg-background/40 hover:border-border"
                  }`}
                >
                  <p className="line-clamp-2 text-foreground/90">{entry.question}</p>
                  <p className="mt-1 text-muted-foreground">
                    {new Date(entry.timestamp).toLocaleTimeString()}
                  </p>
                </button>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}

function SafetyBadge({ flag }: { flag: VerixAnswer["safetyFlag"] }) {
  const cfg = safetyConfig[flag];
  const Icon = cfg.icon;
  return (
    <Badge variant="outline" className={`gap-1.5 whitespace-nowrap ${cfg.className}`}>
      <Icon className="size-3.5" />
      {cfg.label}
    </Badge>
  );
}
