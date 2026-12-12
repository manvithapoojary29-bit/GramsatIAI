import csv

source = "datasets/karnataka_priority_review.csv"
output = "datasets/karnataka_verification_notes.csv"

notes = {
    "krushy aranya protsaha yojane": (
        "needs_update",
        "2025-26 Economic Survey reports allocation for pending "
        "2019-20 and 2020-21 payments. New applications unconfirmed."
    ),
    "nekar samman yojana": (
        "scheme_confirmed",
        "Listed by Karnataka Handlooms Department. Current "
        "application process needs confirmation."
    ),
    "udyogini scheme": (
        "needs_update",
        "Government portal confirms scheme, but current eligibility "
        "and subsidy details need updated guidelines."
    ),
    "bhagyalaxmi scheme": (
    "needs_update",
    "Government district portal confirms the scheme for "
    "girl children in BPL families. Current benefits and "
    "new registration process require confirmation."
),
"direct loans for business enterprise": (
    "needs_update",
    "MyScheme lists KMDC business loans up to Rs.20 lakh "
    "for eligible Karnataka religious minority applicants. "
    "Current loan terms and application availability require "
    "confirmation from KMDC."
),
    "airavata scheme": (
    "needs_update",
    "Historical scheme details found: up to Rs.5 lakh subsidy "
    "for taxi self-employment. Current eligibility, subsidy "
    "and application availability require official confirmation."
)
}

with open(source, "r", encoding="utf-8-sig", newline="") as f:
    rows = list(csv.DictReader(f))

fields = [
    "scheme_name",
    "verification_status",
    "verification_notes"
]

with open(output, "w", encoding="utf-8-sig", newline="") as f:
    writer = csv.DictWriter(f, fieldnames=fields)
    writer.writeheader()

    for row in rows:
        name = row.get("Scheme Name", "")
        match = next(
            (v for k, v in notes.items() if k in name.lower()),
            ("unverified", "Official verification pending.")
        )

        writer.writerow({
            "scheme_name": name,
            "verification_status": match[0],
            "verification_notes": match[1]
        })

print("Verification notes created.")
print("Total schemes:", len(rows))
print("Saved to:", output)