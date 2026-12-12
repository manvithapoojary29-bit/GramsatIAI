"""Crop recommendation KNN model using Python standard library only.

Reads datasets/Crop_recommendation_cleaned.csv (2,200 records) and predicts
suitable crops using min-max range normalized K-Nearest Neighbours.
"""

import csv
import json
import math
import sys
from collections import Counter
from pathlib import Path

DATASET = (
    Path(__file__).resolve().parent.parent
    / "datasets"
    / "Crop_recommendation_cleaned.csv"
)

FEATURES = [
    "N",
    "P",
    "K",
    "temperature",
    "humidity",
    "ph",
    "rainfall",
]


def load_dataset():
    records = []

    with open(DATASET, "r", encoding="utf-8-sig", newline="") as file:
        reader = csv.DictReader(file)

        for row in reader:
            try:
                values = [float(row[column]) for column in FEATURES]
                crop = row["label"].strip()

                if crop:
                    records.append((values, crop))

            except (ValueError, KeyError):
                continue

    if not records:
        raise ValueError("No valid crop records found.")

    return records


def distance(point1, point2):
    return math.sqrt(sum((a - b) ** 2 for a, b in zip(point1, point2)))


def calculate_ranges(records):
    ranges = []
    stats = {}

    for index, feature in enumerate(FEATURES):
        values = [row[0][index] for row in records]
        minimum = min(values)
        maximum = max(values)
        ranges.append(maximum - minimum or 1)
        stats[feature] = {
            "min": round(minimum, 2),
            "max": round(maximum, 2),
            "mean": round(sum(values) / len(values), 2),
        }

    return ranges, stats


def predict_crop(inputs, k=5):
    records = load_dataset()
    ranges, stats = calculate_ranges(records)

    if len(inputs) != len(FEATURES):
        raise ValueError("Please provide all seven input values.")

    if not all(math.isfinite(value) for value in inputs):
        raise ValueError("Input values must be finite numbers.")

    normalized_input = [
        value / ranges[index] for index, value in enumerate(inputs)
    ]

    neighbours = []

    for values, crop in records:
        normalized_values = [
            value / ranges[index] for index, value in enumerate(values)
        ]

        score = distance(normalized_input, normalized_values)
        neighbours.append((score, crop))

    neighbours.sort(key=lambda item: item[0])

    nearest = neighbours[: min(k, len(neighbours))]
    votes = Counter(crop for _, crop in nearest)
    total_votes = sum(votes.values())

    results = [
        {
            "crop": crop,
            "votes": count,
            "percentage": round(count / total_votes * 100, 1),
        }
        for crop, count in votes.most_common(3)
    ]

    return {
        "recommended_crop": results[0]["crop"],
        "alternatives": results,
        "method": "K-Nearest Neighbours (k=5, range-normalized)",
        "records_used": len(records),
        "unique_crops": len({crop for _, crop in records}),
        "nearest_distance": round(nearest[0][0], 4),
        "dataset_file": DATASET.name,
        "feature_ranges": stats,
        "vote_note": (
            "Vote percentages show how many of the 5 closest historical dataset "
            "records matched each crop, not guaranteed yield or success probability."
        ),
    }


if __name__ == "__main__":
    try:
        raw = ""
        if not sys.stdin.isatty():
            raw = sys.stdin.read().strip()

        if raw:
            payload = json.loads(raw)
            inputs = [float(payload[field]) for field in FEATURES]
        else:
            inputs = [90, 42, 43, 20.8, 82, 6.5, 202.9]

        result = predict_crop(inputs)
        print(json.dumps(result))

    except Exception as error:
        print(json.dumps({"error": str(error)}))
        sys.exit(1)
