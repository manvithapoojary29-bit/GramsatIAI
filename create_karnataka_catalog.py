
import csv

source = "datasets/gram_sathi_karnataka_schemes_review.csv"
output = "datasets/karnataka_scheme_catalog.csv"

with open(source, "r", encoding="utf-8-sig", newline="") as f:
    rows = list(csv.DictReader(f))

fields = [
    "Scheme Name",
    "Tags / Categories",
    "Official Link",
    "MyScheme URL",
    "verification_status",
    "verification_notes"
]

with open(output, "w", encoding="utf-8-sig", newline="") as f:
    writer = csv.DictWriter(f, fieldnames=fields)
    writer.writeheader()

    for row in rows:
        writer.writerow({
            field: row.get(field, "")
            for field in fields
        })

print("Karnataka scheme catalogue created!")
print("Total schemes:", len(rows))
print("Saved to:", output)
