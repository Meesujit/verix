"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  Loader2,
  AlertTriangle,
  ShieldAlert,
  SearchX,
  CloudOff,
  MicOff,
  WifiOff,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface GraphQLLabelSection {
  section: string;
  sectionLabel: string;
  text: string;
}

interface GraphQLDrugLabel {
  found: boolean;
  brandName?: string;
  genericName?: string;
  manufacturer?: string;
  sourceUrl: string;
  sections: GraphQLLabelSection[];
}

async function fetchRawLabel(drugName: string): Promise<GraphQLDrugLabel> {
  const res = await fetch("/api/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: /* GraphQL */ `
        query DrugLabel($name: String!) {
          drugLabel(name: $name) {
            found
            brandName
            genericName
            manufacturer
            sourceUrl
            sections {
              section
              sectionLabel
              text
            }
          }
        }
      `,
      variables: { name: drugName },
    }),
  });
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors[0].message);
  return json.data.drugLabel;
}

const EXAMPLE_DRUGS = ["Sertraline", "Warfarin", "Isotretinoin", "Metformin"];

const SAFETY_STATES = [
  {
    title: "Emergency symptoms",
    body: "Halts routine chat and directs the user to emergency care.",
    icon: AlertTriangle,
    tone: "border-destructive/40 bg-[rgba(147,0,10,0.25)] text-destructive",
  },
  {
    title: "Clinician escalation",
    body: "Flags personal dosing & pregnancy-specific risk.",
    icon: ShieldAlert,
    tone: "border-chart-4/40 bg-[rgba(69,43,0,0.25)] text-chart-4",
  },
  {
    title: "Drug label not found",
    body: "Refuses to guess; suggests a generic-ingredient lookup instead.",
    icon: SearchX,
    tone: "border-border bg-card/60 text-foreground",
  },
  {
    title: "FDA API unavailable",
    body: "Pauses cited answers until SPL retrieval recovers — a real outage is distinguished from a drug genuinely having no label.",
    icon: CloudOff,
    tone: "border-border bg-card/60 text-foreground",
  },
  {
    title: "Mic permission denied",
    body: "Offers a browser-permission guide or an instant fallback to the Ask (text) workspace.",
    icon: MicOff,
    tone: "border-border bg-card/60 text-foreground",
  },
  {
    title: "Voice disconnected",
    body: "A subdued, static orb with a one-tap reconnect control.",
    icon: WifiOff,
    tone: "border-border bg-card/60 text-foreground",
  },
] as const;

export function LabelExplorerWorkspace() {
  const [drugName, setDrugName] = useState("Sertraline");
  const [queryInput, setQueryInput] = useState("Sertraline");
  const [activeSection, setActiveSection] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["drugLabel", drugName],
    queryFn: () => fetchRawLabel(drugName),
  });

  const selected = useMemo(
    () => data?.sections.find((s) => s.section === activeSection) ?? data?.sections[0],
    [data, activeSection]
  );

  function search(name: string) {
    setDrugName(name);
    setQueryInput(name);
    setActiveSection(null);
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">FDA Label Explorer</h1>
          {data?.found && (
            <p className="mt-1 font-mono text-xs tracking-[0.04em] text-muted-foreground">
              {data.brandName ?? data.genericName} · {data.manufacturer ?? "openFDA"} · DailyMed SPL
            </p>
          )}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            search(queryInput);
          }}
          className="relative w-full sm:w-96"
        >
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder="Search a drug by brand or generic name…"
            className="w-full rounded-full border border-border bg-card/80 py-2.5 pr-4 pl-11 text-sm outline-none backdrop-blur-xl placeholder:text-muted-foreground focus:border-primary/40"
          />
        </form>
      </div>

      <div className="flex flex-wrap gap-2">
        {EXAMPLE_DRUGS.map((d) => (
          <button
            key={d}
            onClick={() => search(d)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs transition",
              d === drugName
                ? "border-primary/40 bg-primary/10 text-primary"
                : "border-border bg-secondary/40 text-secondary-foreground hover:border-primary/40"
            )}
          >
            {d}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="flex flex-col gap-1 rounded-3xl border border-border bg-card/75 p-4 backdrop-blur-xl lg:col-span-4">
          <p className="px-2 py-1 font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">
            Navigable sections
          </p>
          {isLoading && (
            <div className="flex items-center gap-2 px-2 py-3 text-sm text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" /> Looking up {drugName}…
            </div>
          )}
          {error && <p className="px-2 py-3 text-sm text-destructive">{(error as Error).message}</p>}
          {data && !data.found && (
            <p className="px-2 py-3 text-sm text-muted-foreground">
              No label found for &ldquo;{drugName}&rdquo; in openFDA.
            </p>
          )}
          {data?.sections.map((s) => (
            <button
              key={s.section}
              onClick={() => setActiveSection(s.section)}
              className={cn(
                "flex items-center justify-between rounded-2xl px-4 py-2.5 text-left text-sm transition",
                (selected?.section ?? data.sections[0]?.section) === s.section
                  ? "border border-primary/40 bg-primary/10 text-primary"
                  : "border border-transparent text-foreground/80 hover:bg-secondary/40"
              )}
            >
              <span>{s.sectionLabel}</span>
            </button>
          ))}
        </aside>

        <article className="flex flex-col gap-4 rounded-3xl border border-border bg-card/75 p-6 backdrop-blur-xl lg:col-span-8">
          {selected ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-y-2 border-b border-border/60 pb-2.5">
                <div>
                  <p className="font-mono text-[11px] tracking-[0.08em] text-primary uppercase">
                    {drugName} label
                  </p>
                  <h2 className="font-heading text-xl font-semibold tracking-tight">{selected.sectionLabel}</h2>
                </div>
                <span className="rounded-full border border-chart-5/40 bg-chart-5/10 px-3 py-1 font-mono text-[11px] tracking-[0.08em] text-chart-5 uppercase">
                  Provenance: openFDA SPL
                </span>
              </div>
              <div className="rounded-2xl border border-primary/40 bg-primary/10 p-4 text-sm">
                <p className="font-mono text-[11px] tracking-[0.08em] text-primary uppercase">Verbatim label text</p>
                <p className="mt-1.5 text-foreground">{selected.text}</p>
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Search a drug to browse its real FDA label, section by section.</p>
          )}
        </article>
      </div>

      <section className="flex flex-col gap-4 border-t border-border/40 pt-6">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold">Safety & System States</h2>
          <span className="font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">
            Clinical guardrails & edge cases
          </span>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SAFETY_STATES.map(({ title, body, icon: Icon, tone }) => (
            <div key={title} className={cn("flex gap-3 rounded-2xl border p-4", tone)}>
              <Icon className="mt-0.5 size-5 shrink-0" />
              <div>
                <p className="font-heading text-sm font-semibold">{title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
