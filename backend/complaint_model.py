"""Bilingual Prototype Complaint Classifier (Python stdlib only).

Trained on datasets/village_complaints.csv (1,000 synthetic English and Kannada
records across 8 categories). Uses Multinomial Naive Bayes over word tokens and
Unicode character 3-5-grams so both English and Kannada inputs classify reliably.

IMPORTANT: Training data is 100% synthetic. Clearly flagged as a prototype
until real, consented, anonymized citizen grievance data is available.
"""

import csv
import json
import math
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

DATASET = (
    Path(__file__).resolve().parent.parent
    / "datasets"
    / "village_complaints.csv"
)

TOKEN_RE = re.compile(r"[a-zA-Z0-9]+|[\u0C80-\u0CFF]+")


def extract_features(text: str) -> Counter:
    cleaned = re.sub(r"\s+", " ", (text or "").strip().lower())
    features = Counter()

    tokens = TOKEN_RE.findall(cleaned)
    for tok in tokens:
        features[f"w:{tok}"] += 2
        if len(tok) >= 3:
            for n in (3, 4, 5):
                if len(tok) >= n:
                    for i in range(len(tok) - n + 1):
                        features[f"c{n}:{tok[i:i+n]}"] += 1

    # Add word bigrams for English/Kannada context
    for i in range(len(tokens) - 1):
        features[f"bi:{tokens[i]}_{tokens[i+1]}"] += 2

    return features


def load_dataset():
    rows = []
    with open(DATASET, "r", encoding="utf-8-sig", newline="") as handle:
        for row in csv.DictReader(handle):
            text = (row.get("complaint_text") or "").strip()
            category = (row.get("category") or "").strip()
            language = (row.get("language") or "en").strip()
            if text and category:
                rows.append((text, category, language))
    if not rows:
        raise ValueError("No valid complaint training records found.")
    return rows


class PrototypeNaiveBayes:
    def __init__(self, alpha: float = 0.5):
        self.alpha = alpha
        self.class_doc_counts = Counter()
        self.class_feature_counts = defaultdict(Counter)
        self.class_total_features = Counter()
        self.vocab = set()
        self.total_docs = 0

    def fit(self, samples):
        for text, category, _ in samples:
            self.total_docs += 1
            self.class_doc_counts[category] += 1
            feats = extract_features(text)
            for feat, count in feats.items():
                self.vocab.add(feat)
                self.class_feature_counts[category][feat] += count
                self.class_total_features[category] += count

    def predict_proba(self, text: str):
        feats = extract_features(text)
        vocab_size = max(len(self.vocab), 1)
        log_scores = {}

        for category, doc_count in self.class_doc_counts.items():
            log_prob = math.log(doc_count / self.total_docs)
            denom = self.class_total_features[category] + self.alpha * vocab_size
            cat_feats = self.class_feature_counts[category]

            for feat, count in feats.items():
                if feat in self.vocab:
                    numer = cat_feats[feat] + self.alpha
                    log_prob += count * math.log(numer / denom)

            log_scores[category] = log_prob

        max_log = max(log_scores.values())
        exp_scores = {cat: math.exp(score - max_log) for cat, score in log_scores.items()}
        total_exp = sum(exp_scores.values()) or 1.0

        ranked = sorted(
            (
                {"category": cat, "confidence": round(val / total_exp * 100, 1)}
                for cat, val in exp_scores.items()
            ),
            key=lambda item: item["confidence"],
            reverse=True,
        )
        return ranked


def detect_language(text: str) -> str:
    if re.search(r"[\u0C80-\u0CFF]", text or ""):
        return "kn"
    return "en"


def evaluate_model(rows):
    """Deterministic 5-fold stratified evaluation across synthetic records."""
    by_cat = defaultdict(list)
    for item in rows:
        by_cat[item[1]].append(item)

    correct = 0
    total = 0
    for fold in range(5):
        train_set = []
        test_set = []
        for cat_items in by_cat.values():
            for idx, item in enumerate(cat_items):
                if idx % 5 == fold:
                    test_set.append(item)
                else:
                    train_set.append(item)

        clf = PrototypeNaiveBayes()
        clf.fit(train_set)
        for text, truth, _ in test_set:
            pred = clf.predict_proba(text)[0]["category"]
            if pred == truth:
                correct += 1
            total += 1

    return round(correct / total * 100, 2) if total else 0.0


def classify_complaint(text: str, include_metrics: bool = False):
    cleaned = (text or "").strip()
    if len(cleaned) < 4:
        raise ValueError("Please enter a complaint description (at least 4 characters).")

    rows = load_dataset()
    clf = PrototypeNaiveBayes()
    clf.fit(rows)

    ranked = clf.predict_proba(cleaned)
    detected_lang = detect_language(cleaned)

    response = {
        "predicted_category": ranked[0]["category"],
        "confidence": ranked[0]["confidence"],
        "top_predictions": ranked[:3],
        "detected_language": detected_lang,
        "method": "Multinomial Naive Bayes (Word + Kannada/English Char N-grams)",
        "training_records": len(rows),
        "is_prototype": True,
        "source_type": "synthetic",
        "prototype_notice": (
            "Prototype classifier trained on 1,000 synthetic EN/KN records "
            "(village_complaints.csv). Not validated on real citizen complaints; "
            "please confirm or correct the category before submitting."
        ),
    }

    if include_metrics:
        response["synthetic_5fold_cv_accuracy"] = evaluate_model(rows)

    return response


if __name__ == "__main__":
    try:
        raw = ""
        if not sys.stdin.isatty():
            raw = sys.stdin.read().strip()

        payload = json.loads(raw) if raw else {}
        mode = payload.get("mode", "predict")

        if mode == "info":
            rows = load_dataset()
            acc = evaluate_model(rows)
            print(
                json.dumps(
                    {
                        "method": "Multinomial Naive Bayes (Word + Char N-grams)",
                        "training_records": len(rows),
                        "categories": sorted({r[1] for r in rows}),
                        "languages": dict(Counter(r[2] for r in rows)),
                        "is_prototype": True,
                        "source_type": "synthetic",
                        "synthetic_5fold_cv_accuracy": acc,
                        "note": "Accuracy is measured on synthetic template data only, not real-world complaints.",
                    }
                )
            )
        else:
            text = payload.get("text", "")
            include_metrics = bool(payload.get("include_metrics", False))
            print(json.dumps(classify_complaint(text, include_metrics)))

    except Exception as exc:
        print(json.dumps({"error": str(exc)}))
        sys.exit(1)
