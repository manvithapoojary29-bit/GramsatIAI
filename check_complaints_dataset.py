
import csv
from collections import Counter
from pathlib import Path

file = Path("datasets/village_complaints.csv")

with open(file, encoding="utf-8-sig", newline="") as f:
    rows = list(csv.DictReader(f))

print("TOTAL RECORDS:", len(rows))
print("\nCATEGORY COUNTS:")
for category, count in Counter(r["category"] for r in rows).items():
    print(category, ":", count)

print("\nLANGUAGE COUNTS:")
for language, count in Counter(r["language"] for r in rows).items():
    print(language, ":", count)

empty = sum(
    1 for r in rows
    if not all(r.get(field, "").strip() for field in
               ["complaint_text", "category", "language", "source_type"])
)

print("\nEMPTY RECORDS:", empty)
print("ALL RECORDS SYNTHETIC:",
      all(r["source_type"] == "synthetic" for r in rows))
print("DATASET CHECK COMPLETED")
