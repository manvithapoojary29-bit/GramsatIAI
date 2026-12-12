"""Historical Karnataka 2020 Soil Moisture Analyzer (Python stdlib only).

Reads datasets/karnataka_soil_moisture_2020_cleaned.csv (7,440 records across 30
districts from Jan 1, 2020 to Sep 23, 2020). Always tags responses as historical
2020 data, never live soil conditions.
"""

import csv
import json
import sys
from collections import defaultdict
from pathlib import Path

DATASET = (
    Path(__file__).resolve().parent.parent
    / "datasets"
    / "karnataka_soil_moisture_2020_cleaned.csv"
)

MONTH_NAMES = {
    "01": "Jan 2020",
    "02": "Feb 2020",
    "03": "Mar 2020",
    "04": "Apr 2020",
    "05": "May 2020",
    "06": "Jun 2020",
    "07": "Jul 2020",
    "08": "Aug 2020",
    "09": "Sep 2020",
}


def load_rows():
    with open(DATASET, "r", encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle))


def analyze_district(district_query: str = ""):
    rows = load_rows()
    districts = sorted({r["DistrictName"].strip() for r in rows if r["DistrictName"].strip()})

    selected = district_query.strip().upper() if district_query else districts[0]
    if selected not in districts:
        # Try partial match
        match = next((d for d in districts if selected in d or d in selected), None)
        selected = match or districts[0]

    monthly = defaultdict(lambda: {"vol": [], "vol_pct": [], "agg_pct": []})
    state_monthly = defaultdict(list)

    min_date = "9999/99/99"
    max_date = "0000/00/00"

    for row in rows:
        date_str = row["Date"].strip()
        if date_str < min_date:
            min_date = date_str
        if date_str > max_date:
            max_date = date_str

        month_key = date_str[5:7]
        vol = float(row["Average SoilMoisture Volume (at 15cm)"])
        vol_pct = float(row["Volume Soilmoisture percentage (at 15cm)"])
        agg_pct = float(row["Aggregate Soilmoisture Percentage (at 15cm)"])

        state_monthly[month_key].append(vol_pct)

        if row["DistrictName"].strip().upper() == selected:
            monthly[month_key]["vol"].append(vol)
            monthly[month_key]["vol_pct"].append(vol_pct)
            monthly[month_key]["agg_pct"].append(agg_pct)

    monthly_series = []
    all_vol_pct = []
    all_vol = []

    for month_key in sorted(monthly.keys()):
        bucket = monthly[month_key]
        avg_vol = sum(bucket["vol"]) / len(bucket["vol"])
        avg_pct = sum(bucket["vol_pct"]) / len(bucket["vol_pct"])
        state_avg_pct = sum(state_monthly[month_key]) / len(state_monthly[month_key])
        all_vol_pct.extend(bucket["vol_pct"])
        all_vol.extend(bucket["vol"])

        monthly_series.append(
            {
                "month_code": month_key,
                "label": MONTH_NAMES.get(month_key, month_key),
                "observations": len(bucket["vol_pct"]),
                "avg_volume_15cm": round(avg_vol, 2),
                "avg_volume_pct_15cm": round(avg_pct, 2),
                "min_volume_pct_15cm": round(min(bucket["vol_pct"]), 2),
                "max_volume_pct_15cm": round(max(bucket["vol_pct"]), 2),
                "state_avg_volume_pct_15cm": round(state_avg_pct, 2),
            }
        )

    peak_month = max(monthly_series, key=lambda m: m["avg_volume_pct_15cm"])
    driest_month = min(monthly_series, key=lambda m: m["avg_volume_pct_15cm"])

    return {
        "is_live": False,
        "historical_year": 2020,
        "date_range": {"start": min_date, "end": max_date},
        "dataset_file": DATASET.name,
        "total_dataset_records": len(rows),
        "districts": districts,
        "selected_district": selected,
        "district_records": len(all_vol_pct),
        "summary": {
            "avg_volume_pct_15cm": round(sum(all_vol_pct) / len(all_vol_pct), 2),
            "min_volume_pct_15cm": round(min(all_vol_pct), 2),
            "max_volume_pct_15cm": round(max(all_vol_pct), 2),
            "avg_volume_15cm": round(sum(all_vol) / len(all_vol), 2),
            "peak_moisture_month": peak_month["label"],
            "peak_moisture_pct": peak_month["avg_volume_pct_15cm"],
            "lowest_moisture_month": driest_month["label"],
            "lowest_moisture_pct": driest_month["avg_volume_pct_15cm"],
        },
        "monthly_trends": monthly_series,
        "disclaimer": (
            "Historical 2020 dataset only (Jan 2020 - Sep 2020 at 15 cm depth). "
            "These measurements do NOT represent current or live soil moisture."
        ),
    }


if __name__ == "__main__":
    try:
        raw = ""
        if not sys.stdin.isatty():
            raw = sys.stdin.read().strip()
        payload = json.loads(raw) if raw else {}
        district = payload.get("district", "")
        print(json.dumps(analyze_district(district)))
    except Exception as exc:
        print(json.dumps({"error": str(exc)}))
        sys.exit(1)
