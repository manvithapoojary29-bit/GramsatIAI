# Gram Sathi AI — Backend API Documentation

**Base URL:** `http://localhost:5000` (configurable via `PORT` in `.env.local`)

## Health & Metadata
- `GET /` — Service banner (`name`, `status`, `version`)
- `GET /api/health` — Live health check, weather API config flag, AI provider status
- `GET /api/districts` — List of 30 Karnataka districts with Kannada labels & HQ coordinates
- `GET /api/resources` and `GET /api/resources/:module` — Verified official portal directory
- `GET /api/system/status` — Dataset count, scheme count, Supabase schema readiness, weather/AI configuration status

## 1. Smart Farming
- `POST /api/farming/predict`
  - **Body:** `{ N, P, K, temperature, humidity, ph, rainfall }` (numeric)
  - **Execution:** Spawns `py -3.12 backend/crop_model.py` (KNN on 2,200 records in `datasets/Crop_recommendation_cleaned.csv`)
  - **Response:** `{ recommended_crop, alternatives, method, records_used, unique_crops, nearest_distance, vote_note }`
- `GET /api/farming/soil-moisture?district=MYSORE`
  - **Execution:** Spawns `py -3.12 backend/soil_moisture_analyzer.py` on `datasets/karnataka_soil_moisture_2020_cleaned.csv`
  - **Response:** `{ is_live: false, historical_year: 2020, districts, selected_district, summary, monthly_trends, disclaimer }`

## 2. Government Schemes
- `GET /api/schemes/meta` — Totals by scope, category, and verification status across 2,066 records
- `GET /api/schemes?q=&scope=karnataka_and_central&category=&verificationStatus=&page=1&limit=12` — Paginated search over `gov_myscheme_data.csv` merged with verification overlays
- `POST /api/schemes/match` — Body: `{ age, state, occupation, annualIncome, socialCategory, gender, isBpl, keyword }`. Returns indicative matches with explicit `reasonsMatched`, `reasonsToCheck`, `exclusionsFound`, and disclaimer.

## 3. Complaints & Grievances
- `POST /api/complaints/classify` — Body: `{ text, includeMetrics }`. Spawns `py -3.12 backend/complaint_model.py` (Naive Bayes prototype on 1,000 synthetic EN/KN records). Returns predicted category, top 3 probabilities, and prototype notice.
- `GET /api/complaints/model-info` — Returns synthetic dataset stats and 5-fold CV accuracy.
- *Persistence & Tracking:* Citizen complaints are written directly to Supabase (`complaints` & `complaint_status_history`) protected by RLS, and tracked anonymously via Supabase RPC `track_complaint_status(ref_no)`.

## 4. Jobs & Employment
- `GET /api/jobs?q=&sector=&qualification=&skill=` — Searches verified official portals (KPSC, NCS, KEA, Kaushalya Karnataka, NAPS, RSETI, KSP) with last verified dates.
- `POST /api/jobs/analyze-resume` — Body: `{ fullName, district, educationLevel, skills, experienceYears, preferredSector, resumeSummary }`. Returns readiness score, resume improvement tips, matching portals, and livelihood schemes.

## 5. Rural Marketplace Helpers
- `POST /api/marketplace/generate-description` — Generates bilingual EN/KN product listing copy.
- `GET /api/marketplace/expand-query?q=` — Expands English/Kannada agricultural search synonyms.
- *Listings, Images & Inquiries:* Stored directly in Supabase `marketplace_listings`, `marketplace_inquiries`, and Storage bucket `marketplace-images`.

## 6. Healthcare
- `GET /api/healthcare/directory?district=MYSORE` — Returns emergency contacts (108, 104, 112, 14416), ABDM/NHM official facility lookup links, preventive guides, and health schemes from dataset.
- `POST /api/healthcare/info` — Body: `{ query, language }`. Safety-guarded health info responder that triages emergency red flags to 108 and refuses medical diagnosis/prescriptions.

## 7. Education
- `GET /api/education/scholarships?q=&level=&category=&scope=` — Filters scholarship entries from `gov_myscheme_data.csv`.

## 8. Weather & Climate
- `GET /api/weather?district=MYSORE&village=` — Fetches live OpenWeatherMap current weather & forecast + farming advisories when `WEATHER_API_KEY` is configured; otherwise returns `configured: false` with official IMD/KSNDMC links.

## 9. Bilingual AI Assistant
- `GET /api/assistant/status` — Reports whether Gemini/OpenAI key is configured or running in dataset-retrieval fallback mode.
- `POST /api/assistant/chat` — Body: `{ message, moduleContext, language }`.

## 10. Protected Admin Endpoints (Require Supabase Bearer Token + Admin Role or `ADMIN_EMAILS`)
- `GET /api/admin/overview`
- `PATCH /api/admin/complaints/:id`
- `PATCH /api/admin/marketplace/:id`
