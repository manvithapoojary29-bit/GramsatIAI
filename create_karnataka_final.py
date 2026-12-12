
import csv
import re

source = "datasets/karnataka_priority_review.csv"
verification = "datasets/karnataka_verification_notes.csv"
output = "datasets/gram_sathi_karnataka_schemes_review.csv"

def normalize(name):
    return re.sub(r"[^a-z0-9]", "", name.lower())

# Read original Karnataka scheme records
with open(source, "r", encoding="utf-8-sig", newline="") as f:
    schemes = list(csv.DictReader(f))

# Read verification notes
with open(verification, "r", encoding="utf-8-sig", newline="") as f:
    notes = {
        normalize(row["scheme_name"]): row
        for row in csv.DictReader(f)
    }

# Preserve every original column and add verification fields
fields = list(schemes[0].keys()) + [
    "verification_status",
    "verification_notes",
    "publication_status"
]

with open(output, "w", encoding="utf-8-sig", newline="") as f:
    writer = csv.DictWriter(f, fieldnames=fields)
    writer.writeheader()

    for scheme in schemes:
        name = scheme.get("Scheme Name", "")
        verification_row = notes.get(normalize(name), {})

        status = verification_row.get(
            "verification_status", "unverified"
        )

        scheme["verification_status"] = status
        scheme["verification_notes"] = verification_row.get(
            "verification_notes", "Verification pending."
        )

        # Keep schemes out of public display until reviewed
        scheme["publication_status"] = "hold_for_review"

        writer.writerow(scheme)

print("Karnataka review dataset created!")
print("Total schemes:", len(schemes))
print("Saved to:", output)
