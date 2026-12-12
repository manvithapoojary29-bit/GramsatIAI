# Gram Sathi AI — Dataset Documentation

**Last Audited Date:** 2026-11-27  
**Audit Script:** `py -3.12 scripts/inspect_datasets.py`  
**Original Dataset Integrity:** All original CSV files inside `datasets/` were preserved unmodified.

---

## Summary Table

| Dataset File | Source | Records | Unique | Duplicates | Missing Cells | Intended Module |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| `Crop_recommendation_cleaned.csv` | Cleaned copy of `Crop_recommendation.csv` (via `prepare_farming_data.py`) | 2,200 | 2,200 | 0 | 0 | Smart Farming (KNN ML Model) |
| `Crop_recommendation.csv` | Standard agricultural crop recommendation dataset | 2,200 | 2,200 | 0 | 0 | Smart Farming (Original) |
| `karnataka_soil_moisture_2020_cleaned.csv` | Cleaned copy of `karnataka_soil_moisture_2020.csv` | 7,440 | 7,440 | 0 | 0 | Smart Farming / Historical Soil Context |
| `karnataka_soil_moisture_2020.csv` | Historical Karnataka 15 cm soil moisture records (Jan–Sep 2020) | 7,440 | 7,440 | 0 | 0 | Smart Farming (Original) |
| `gov_myscheme_data.csv` | MyScheme public scheme export | 2,066 | 2,066 | 0 | 1,688 | Government Schemes, Education, Healthcare |
| `gram_sathi_karnataka_schemes_review.csv` | Curated Karnataka schemes with verification notes | 22 | 22 | 0 | 12 | Government Schemes (Karnataka Priority Overlay) |
| `gram_sathi_schemes_review.csv` | Structured central priority schemes review | 8 | 8 | 0 | 48 | Government Schemes (Structured Criteria Overlay) |
| `central_focused_candidates.csv` | Rural-focused central scheme candidates | 339 | 339 | 0 | 233 | Government Schemes (Topic & Review Overlay) |
| `central_rural_candidates_review.csv` | Rural candidate central schemes | 502 | 502 | 0 | 363 | Scheme Review Archive |
| `central_schemes_review.csv` | Central schemes subset from MyScheme | 527 | 527 | 0 | 384 | Scheme Review Archive |
| `central_priority_review.csv` | High-priority central scheme shortlist | 8 | 8 | 0 | 6 | Scheme Review Archive |
| `karnataka_priority_review.csv` | Karnataka schemes with category & priority | 22 | 22 | 0 | 12 | Scheme Review Archive |
| `karnataka_schemes_review.csv` | Karnataka subset from MyScheme | 22 | 22 | 0 | 12 | Scheme Review Archive |
| `karnataka_scheme_catalog.csv` | Compact Karnataka catalog with links & notes | 22 | 22 | 0 | 5 | Scheme Review Archive |
| `karnataka_verification_notes.csv` | Manual verification status & notes for Karnataka schemes | 22 | 22 | 0 | 0 | Government Schemes Verification Overlay |
| `village_complaints.csv` | Synthetic bilingual EN/KN dataset (`create_complaints_dataset.py`) | 1,000 | 1,000 | 0 | 0 | Complaints (Prototype ML Classifier) |

---

## Detailed Dataset Profiles

### 1. `Crop_recommendation_cleaned.csv`
- **Columns (8):** `N`, `P`, `K`, `temperature`, `humidity`, `ph`, `rainfall`, `label`
- **Coverage:** 22 crop classes (`apple`, `banana`, `blackgram`, `chickpea`, `coconut`, `coffee`, `cotton`, `grapes`, `jute`, `kidneybeans`, `lentil`, `maize`, `mango`, `mothbeans`, `mungbean`, `muskmelon`, `orange`, `papaya`, `pigeonpeas`, `pomegranate`, `rice`, `watermelon`).
- **Observed Numeric Ranges:**
  - `N`: 0.00 – 140.00 (mean 50.55)
  - `P`: 5.00 – 145.00 (mean 53.36)
  - `K`: 5.00 – 205.00 (mean 48.15)
  - `temperature`: 8.83 – 43.68 °C (mean 25.62)
  - `humidity`: 14.26 – 99.98 % (mean 71.48)
  - `ph`: 3.50 – 9.94 pH (mean 6.47)
  - `rainfall`: 20.21 – 298.56 mm (mean 103.46)
- **Data Quality:** Complete (0 missing cells, 0 duplicates).
- **Limitations:** Soil N, P, K values represent standard dataset nutrient ratios commonly mapped to kg/ha in agricultural advisories, but the CSV header itself does not embed unit strings. Neighbour vote percentages reflect KNN proximity inside this 2,200-record dataset—not guaranteed field yield or economic viability in a specific Karnataka taluk.

### 2. `karnataka_soil_moisture_2020_cleaned.csv`
- **Columns (7):** `Date`, `State Name`, `DistrictName`, `Average Soilmoisture Level (at 15cm)`, `Average SoilMoisture Volume (at 15cm)`, `Aggregate Soilmoisture Percentage (at 15cm)`, `Volume Soilmoisture percentage (at 15cm)`
- **Coverage:** 30 Karnataka districts across 248 dates (`2020/01/01` to `2020/09/23`).
- **Data Quality:** 0 missing cells, 0 duplicates. Note that `Average Soilmoisture Level (at 15cm)` and `Aggregate Soilmoisture Percentage (at 15cm)` contain `0` for ~56–60% of rows (`2,997/7,440` and `3,282/7,440` non-zero), whereas `Average SoilMoisture Volume (at 15cm)` (98.38–3041.55) and `Volume Soilmoisture percentage (at 15cm)` (3.87–45.66%) are non-zero across all 7,440 rows.
- **Limitations:** Strictly **historical 2020 data** (Jan–Sep 2020 only). Must never be presented as live or current field soil moisture.

### 3. `gov_myscheme_data.csv` & Review Overlays
- **Columns (16):** `Scheme Name`, `Scheme Slug`, `Level`, `State / UT / Ministry`, `Application Mode`, `Tags / Categories`, `Description`, `Eligibility Criteria`, `Eligibility (General)`, `Exclusions / Ineligibility`, `Benefits`, `Application Process`, `Documents Required`, `Frequently Asked Questions (FAQs)`, `Official Link`, `MyScheme URL`
- **Distribution:** 527 Central Government schemes and 1,539 State/UT schemes (including 22 Karnataka state schemes). Contains ~483 education/scholarship-tagged entries and ~128 health-tagged entries.
- **Missing Cells:** 1,688 missing cells—primarily `Exclusions / Ineligibility` (1,665 missing), `Tags / Categories` (16), `Documents Required` (4), `Eligibility (General)` (2), `Eligibility Criteria` (1).
- **Limitations:** Static export; schemes may change guidelines, close application windows, or require updated official confirmation. Overlays (`gram_sathi_karnataka_schemes_review.csv`, `gram_sathi_schemes_review.csv`, `central_focused_candidates.csv`) are merged so every scheme displays an explicit verification badge (`Verified from official source`, `Needs verification`, or `Historical or outdated record`).

### 4. `village_complaints.csv`
- **Columns (4):** `complaint_text`, `category`, `language`, `source_type`
- **Coverage:** 1,000 synthetic complaints balanced evenly across 8 categories (125 each: `Water Supply`, `Roads`, `Electricity`, `Sanitation`, `Agriculture`, `Healthcare`, `Education`, `Other`) in English (`en`, ~504) and Kannada (`kn`, ~496).
- **Data Quality:** 0 missing cells, 0 duplicates; all rows marked `source_type = synthetic`.
- **Limitations:** Generated combinatorially from templates (`create_complaints_dataset.py`). Suitable ONLY as a prototype classifier baseline; must not be represented as real-world validated accuracy until real, consented, anonymized citizen grievance data is collected.
