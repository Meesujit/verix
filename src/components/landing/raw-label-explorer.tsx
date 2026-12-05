"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Database, Loader2 } from "lucide-react";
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

/**
 * Deliberately queries the same openFDA data via a separate GraphQL endpoint rather than reusing
 * the agent's REST response — this panel is the "show your work" transparency layer: a raw,
 * unsynthesized view of exactly what the agent could see, fetched independently.
 *
 * `embedded` renders it always-open with no collapsible header, for use inside the Evidence
 * Inspector's "Raw Label" tab (where the tab itself is the open/closed toggle).
 */
export function RawLabelExplorer({ drugName, embedded = false }: { drugName: string; embedded?: boolean }) {
  const [open, setOpen] = useState(embedded);
  const { data, isLoading, error } = useQuery({
    queryKey: ["drugLabel", drugName],
    queryFn: () => fetchRawLabel(drugName),
    enabled: open,
  });

  const body = (
    <div className={cn("flex flex-col gap-3 text-sm", embedded ? "" : "border-t border-border/60 p-4")}>
      {isLoading && (
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" /> Querying /api/graphql…
        </div>
      )}
      {error && <p className="text-destructive">{(error as Error).message}</p>}
      {data && !data.found && (
        <p className="text-muted-foreground">No label found for this name in openFDA.</p>
      )}
      {data?.found && (
        <div className="flex flex-col gap-3">
          <p className="font-mono text-[11px] tracking-[0.08em] text-chart-5 uppercase">
            Source: {" "}
            <a href={data.sourceUrl} target="_blank" rel="noreferrer" className="underline">
              api.fda.gov
            </a>
          </p>
          {data.sections.map((s) => (
            <div key={s.section} className="rounded-xl border border-border bg-secondary/30 p-3">
              <p className="mb-1 font-medium text-foreground/90">{s.sectionLabel}</p>
              <p className="text-muted-foreground">{s.text}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  if (embedded) return body;

  return (
    <div className="rounded-2xl border border-border">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-xs font-medium text-muted-foreground transition hover:text-foreground"
      >
        <span className="flex items-center gap-1.5">
          <Database className="size-3.5" />
          View raw FDA label for &ldquo;{drugName}&rdquo; (via GraphQL)
        </span>
        <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} />
      </button>
      {open && body}
    </div>
  );
}
