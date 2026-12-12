
import csv
from collections import Counter

file = "datasets/gram_sathi_karnataka_schemes_review.csv"

with open(file, "r", encoding="utf-8-sig", newline="") as f:
    rows = list(csv.DictReader(f))

print("TOTAL SCHEMES:", len(rows))
print("\nVERIFICATION STATUS:")

counts = Counter(
    row["verification_status"] for row in rows
)

for status, count in counts.items():
    print(status, ":", count)

print("\nPUBLICATION STATUS:")
print(Counter(row["publication_status"] for row in rows))

print("\nDUPLICATE SCHEME NAMES:")
names = [row["Scheme Name"].strip().lower() for row in rows]
duplicates = [name for name, count in Counter(names).items() if count > 1]
print(duplicates if duplicates else "None")

print("\nDATASET CHECK:")
print("All 22 records present:", len(rows) == 22)
print("All records have verification status:",
      all(row["verification_status"] for row in rows))
print("All records held for review:",
      all(row["publication_status"] == "hold_for_review"
          for row in rows))
