"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Mic, Send, FileWarning, Repeat2, Baby } from "lucide-react";

const EXAMPLE_PROMPTS = [
  { icon: FileWarning, text: "What are the boxed warnings for warfarin?" },
  { icon: Repeat2, text: "What interactions are listed for sertraline?" },
  { icon: Baby, text: "What does the label say about pregnancy risk for isotretinoin?" },
];

/** Landing-page entry point into the real `/ask` text-agent flow — submitting here hands the
 * question off via a `?q=` param rather than duplicating AgentDemo's fetch/mutation logic. */
export function QuickAsk() {
  const router = useRouter();
  const [question, setQuestion] = useState("");

  function submit(q: string) {
    const trimmed = q.trim();
    if (!trimmed) return;
    router.push(`/ask?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(question);
        }}
        className="flex flex-col gap-1.5 rounded-3xl border border-border bg-card/80 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.35),0_0_40px_rgba(45,212,191,0.06)] backdrop-blur-xl"
      >
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit(question);
            }
          }}
          rows={2}
          placeholder="Ask about a drug, its warnings, interactions, or usage…"
          className="min-h-14 w-full resize-none bg-transparent px-1 py-1 text-base outline-none placeholder:text-muted-foreground"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-2.5">
          <span className="flex items-center gap-2 rounded-full border border-border bg-secondary/60 px-4 py-2 text-sm text-foreground">
            <CheckCircle2 className="size-[15px] text-primary" />
            FDA label lookup
          </span>
          <div className="flex items-center gap-2">
            <Link
              href="/talk"
              title="Switch to a live voice conversation"
              className="flex size-11 items-center justify-center rounded-full border border-primary/60 bg-secondary/60 text-primary transition hover:bg-primary/10"
            >
              <Mic className="size-[18px]" />
            </Link>
            <button
              type="submit"
              disabled={!question.trim()}
              className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground transition hover:brightness-110 disabled:opacity-50"
            >
              <Send className="size-[18px]" />
            </button>
          </div>
        </div>
      </form>

      <div className="mt-8">
        <p className="px-1 font-mono text-[11px] tracking-[0.18em] text-muted-foreground uppercase">
          Try an example
        </p>
        <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {EXAMPLE_PROMPTS.map(({ icon: Icon, text }) => (
            <button
              key={text}
              onClick={() => submit(text)}
              className="flex items-start gap-2 rounded-2xl border border-border bg-card/65 p-4 text-left text-sm text-foreground backdrop-blur-xl transition hover:border-primary/40"
            >
              <Icon className="mt-0.5 size-5 shrink-0 text-primary" />
              {text}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
