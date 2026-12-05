#!/usr/bin/env python3
"""
Builds data/drug-index.json: the N most-labeled brand-name drugs in openFDA's database,
via its count aggregation endpoint. Not used at request time (the agent queries openFDA
live) -- this is a standalone offline utility for seeding future example-question or
autocomplete lists from real label-frequency data instead of a hand-picked list.

Stdlib only, no dependencies: urllib against the same public openFDA API the app's
TypeScript side calls (see src/lib/openfda.ts).

Usage: python scripts/fetch_drug_index.py [--limit 50]
"""

import argparse
import json
import sys
import urllib.error
import urllib.request
from pathlib import Path

OPENFDA_COUNT_URL = (
    "https://api.fda.gov/drug/label.json"
    "?count=openfda.brand_name.exact&limit={limit}"
)
OUTPUT_PATH = Path(__file__).resolve().parent.parent / "data" / "drug-index.json"


def fetch_top_brand_names(limit: int) -> list[str]:
    url = OPENFDA_COUNT_URL.format(limit=limit)
    try:
        with urllib.request.urlopen(url, timeout=15) as response:
            payload = json.load(response)
    except urllib.error.URLError as exc:
        print(f"Failed to reach openFDA: {exc}", file=sys.stderr)
        sys.exit(1)

    results = payload.get("results", [])
    # Brand names come back upper-cased from this endpoint; title-case for display.
    return [entry["term"].title() for entry in results if entry.get("term")]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--limit", type=int, default=50, help="Number of drug names to fetch.")
    args = parser.parse_args()

    names = fetch_top_brand_names(args.limit)
    if not names:
        print("openFDA returned no results.", file=sys.stderr)
        sys.exit(1)

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(json.dumps(names, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(names)} drug names to {OUTPUT_PATH}")


if __name__ == "__main__":
    main()
