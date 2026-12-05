"""
Grounding source: openFDA Drug Label API (api.fda.gov). Free, no API key, rate-limited to
240 req/min per IP without a key -- fine for a demo. Docs: https://open.fda.gov/apis/drug/label/

Python port of the TypeScript client at src/lib/openfda.ts, used by the Next.js REST/GraphQL
endpoints. Kept identical in behavior so both the text demo and the live voice agent cite the
label the same way.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from urllib.parse import quote

import httpx

OPENFDA_BASE = "https://api.fda.gov/drug/label.json"

LABEL_SECTIONS = [
    "boxed_warning",
    "indications_and_usage",
    "dosage_and_administration",
    "contraindications",
    "warnings_and_cautions",
    "warnings",
    "adverse_reactions",
    "drug_interactions",
    "pregnancy",
]

SECTION_LABELS = {
    "boxed_warning": "Boxed Warning",
    "indications_and_usage": "Indications & Usage",
    "dosage_and_administration": "Dosage & Administration",
    "contraindications": "Contraindications",
    "warnings_and_cautions": "Warnings & Precautions",
    "warnings": "Warnings",
    "adverse_reactions": "Adverse Reactions",
    "drug_interactions": "Drug Interactions",
    "pregnancy": "Pregnancy",
}

MAX_SECTION_CHARS = 1400

_UNSAFE_QUERY_CHARS = re.compile(r'["+\-&|!(){}\[\]^~*?:\\/]')
_TRAILING_WORD = re.compile(r"\s+\S*$")


@dataclass
class LabelSection:
    section: str
    text: str


@dataclass
class DrugLabelResult:
    query: str
    found: bool
    source_url: str
    brand_name: str | None = None
    generic_name: str | None = None
    manufacturer: str | None = None
    sections: list[LabelSection] = field(default_factory=list)


def _truncate(text: str, max_len: int) -> str:
    if len(text) <= max_len:
        return text
    return _TRAILING_WORD.sub("", text[:max_len]) + "…"


def _escape_for_fda_query(value: str) -> str:
    return _UNSAFE_QUERY_CHARS.sub(" ", value).strip()


async def lookup_drug_label(raw_query: str) -> DrugLabelResult:
    """Looks up a drug's FDA label by brand or generic name. Tries brand name first (what
    patients/HCPs actually say), falls back to generic name, then substance name."""
    query = _escape_for_fda_query(raw_query)
    fallback_url = f'{OPENFDA_BASE}?search=openfda.brand_name:"{quote(query)}"'

    if not query:
        return DrugLabelResult(query=raw_query, found=False, source_url=fallback_url)

    attempts = [
        f'openfda.brand_name:"{query}"',
        f'openfda.generic_name:"{query}"',
        f'openfda.substance_name:"{query}"',
    ]

    async with httpx.AsyncClient(timeout=8.0) as client:
        for search in attempts:
            url = f"{OPENFDA_BASE}?search={quote(search)}&limit=1"
            try:
                res = await client.get(url)
                if res.status_code != 200:
                    continue
                data = res.json()
                result = (data.get("results") or [None])[0]
                if not result:
                    continue

                sections: list[LabelSection] = []
                for key in LABEL_SECTIONS:
                    value = result.get(key)
                    if isinstance(value, list) and value and isinstance(value[0], str):
                        sections.append(
                            LabelSection(
                                section=key, text=_truncate(value[0], MAX_SECTION_CHARS)
                            )
                        )

                openfda = result.get("openfda") or {}
                return DrugLabelResult(
                    query=raw_query,
                    found=len(sections) > 0,
                    brand_name=(openfda.get("brand_name") or [None])[0],
                    generic_name=(openfda.get("generic_name") or [None])[0],
                    manufacturer=(openfda.get("manufacturer_name") or [None])[0],
                    sections=sections,
                    source_url=url,
                )
            except httpx.HTTPError:
                continue

    return DrugLabelResult(query=raw_query, found=False, source_url=fallback_url)
