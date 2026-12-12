
import csv
from pathlib import Path
from collections import Counter

folder = Path("datasets")

files = [
    "Crop_recommendation.csv",
    "karnataka_soil_moisture_2020.csv"
]

for filename in files:
    source = folder / filename
    output = folder / (source.stem + "_cleaned.csv")

    with open(source, "r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        fields = reader.fieldnames
        rows = list(reader)

    if not fields:
        print("ERROR: No columns found in", filename)
        continue

    # Remove completely empty rows
    rows = [
        row for row in rows
        if any(str(value or "").strip() for value in row.values())
    ]

    # Remove exact duplicate records
    unique_rows = []
    seen = set()

    for row in rows:
        key = tuple((row.get(col) or "").strip() for col in fields)
        if key not in seen:
            seen.add(key)
            unique_rows.append(row)

    # Count missing cells
    missing = sum(
        1 for row in unique_rows
        for col in fields
        if not str(row.get(col) or "").strip()
    )

    with open(output, "w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fields)
        writer.writeheader()
        writer.writerows(unique_rows)

    print("\nDataset:", filename)
    print("Original records:", len(rows))
    print("Clean records:", len(unique_rows))
    print("Duplicates removed:", len(rows) - len(unique_rows))
    print("Missing cells:", missing)
    print("Columns:", len(fields))
    print("Saved:", output)

print("\nFarming dataset preparation completed.")
