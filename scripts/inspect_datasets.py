"""Reusable dataset inspection script for Gram Sathi AI.

Uses Python standard library only (csv, pathlib, collections) to avoid
third-party binary restrictions while auditing all datasets without modifying
original CSV files.
"""

import csv
import json
from collections import Counter
from pathlib import Path

DATASETS_DIR = Path(__file__).resolve().parent.parent / "datasets"


def inspect_csv(path: Path) -> dict:
    with open(path, "r", encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        columns = reader.fieldnames or []
        rows = list(reader)

    seen = set()
    duplicates = 0
    missing_by_col = Counter()
    total_missing = 0

    for row in rows:
        key = tuple((row.get(col) or "").strip() for col in columns)
        if key in seen:
            duplicates += 1
        else:
            seen.add(key)

        for col in columns:
            val = (row.get(col) or "").strip()
            if not val:
                missing_by_col[col] += 1
                total_missing += 1

    return {
        "file": path.name,
        "size_bytes": path.stat().st_size,
        "records": len(rows),
        "unique_records": len(seen),
        "duplicates": duplicates,
        "columns_count": len(columns),
        "columns": columns,
        "missing_cells": total_missing,
        "columns_with_missing": dict(missing_by_col),
    }


def main():
    files = sorted(DATASETS_DIR.glob("*.csv"))
    report = [inspect_csv(path) for path in files]
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
