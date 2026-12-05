/**
 * Grounding source: openFDA Drug Label API (api.fda.gov). Free, no API key, rate-limited to
 * 240 req/min per IP without a key — fine for a demo. Docs: https://open.fda.gov/apis/drug/label/
 */

const OPENFDA_BASE = "https://api.fda.gov/drug/label.json";

const LABEL_SECTIONS = [
  "boxed_warning",
  "indications_and_usage",
  "dosage_and_administration",
  "contraindications",
  "warnings_and_cautions",
  "warnings",
  "adverse_reactions",
  "drug_interactions",
  "pregnancy",
] as const;

export type LabelSectionName = (typeof LABEL_SECTIONS)[number];

export interface LabelSection {
  section: LabelSectionName;
  text: string;
}

export interface DrugLabelResult {
  query: string;
  found: boolean;
  brandName?: string;
  genericName?: string;
  manufacturer?: string;
  sections: LabelSection[];
  sourceUrl: string;
}

const MAX_SECTION_CHARS = 1400;

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max).replace(/\s+\S*$/, "") + "…";
}

function escapeForFdaQuery(value: string): string {
  // openFDA uses Lucene query syntax; strip characters that would break the query string.
  return value.replace(/["+\-&|!(){}[\]^~*?:\\/]/g, " ").trim();
}

/**
 * Looks up a drug's FDA label by brand or generic name. Tries brand name first (what patients/HCPs
 * actually say), falls back to generic name, then a loose full-text search.
 */
export async function lookupDrugLabel(rawQuery: string): Promise<DrugLabelResult> {
  const query = escapeForFdaQuery(rawQuery);
  const sourceUrl = `https://api.fda.gov/drug/label.json?search=openfda.brand_name:"${encodeURIComponent(
    query
  )}"`;

  if (!query) {
    return { query: rawQuery, found: false, sections: [], sourceUrl };
  }

  const attempts = [
    `openfda.brand_name:"${query}"`,
    `openfda.generic_name:"${query}"`,
    `openfda.substance_name:"${query}"`,
  ];

  // Distinguish "the API responded and genuinely has no match" (found: false, a real answer)
  // from "every attempt failed to even get a response" (a service failure -- the caller must
  // not treat this as "no label exists", since that would mislead both the agent and the user).
  let anyAttemptSucceeded = false;
  let lastFailure: string | null = null;

  for (const search of attempts) {
    const url = `${OPENFDA_BASE}?search=${encodeURIComponent(search)}&limit=1`;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) {
        lastFailure = `HTTP ${res.status}`;
        continue;
      }
      anyAttemptSucceeded = true;
      const data = await res.json();
      const result = data?.results?.[0];
      if (!result) continue;

      const sections: LabelSection[] = [];
      for (const key of LABEL_SECTIONS) {
        const value = result[key];
        if (Array.isArray(value) && value.length > 0 && typeof value[0] === "string") {
          sections.push({ section: key, text: truncate(value[0], MAX_SECTION_CHARS) });
        }
      }

      return {
        query: rawQuery,
        found: sections.length > 0,
        brandName: result.openfda?.brand_name?.[0],
        genericName: result.openfda?.generic_name?.[0],
        manufacturer: result.openfda?.manufacturer_name?.[0],
        sections,
        sourceUrl: url,
      };
    } catch (err) {
      lastFailure = err instanceof Error ? err.message : String(err);
      continue;
    }
  }

  if (!anyAttemptSucceeded && lastFailure) {
    throw new Error(`Could not retrieve a verified label from openFDA (${lastFailure}).`);
  }

  return { query: rawQuery, found: false, sections: [], sourceUrl };
}

export const SECTION_LABELS: Record<LabelSectionName, string> = {
  boxed_warning: "Boxed Warning",
  indications_and_usage: "Indications & Usage",
  dosage_and_administration: "Dosage & Administration",
  contraindications: "Contraindications",
  warnings_and_cautions: "Warnings & Precautions",
  warnings: "Warnings",
  adverse_reactions: "Adverse Reactions",
  drug_interactions: "Drug Interactions",
  pregnancy: "Pregnancy",
};
