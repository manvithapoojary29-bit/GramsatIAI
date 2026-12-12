# Gram Sathi AI — Bilingual Rural Citizen Support Platform (Karnataka)

Gram Sathi AI is a full-stack, bilingual (English & ಕನ್ನಡ) web application built for rural citizens in Karnataka, India—supporting farmers, students, job seekers, rural sellers, and villagers across eight functional modules.

## Technology Stack
- **Frontend:** React 19, Vite, CSS, Lucide React (`src/`)
- **Backend:** Node.js, Express 5 (`backend/server.js`, `backend/services/`)
- **Machine Learning (Python 3.12 stdlib only):** `backend/crop_model.py`, `backend/soil_moisture_analyzer.py`, `backend/complaint_model.py` (no Pandas/NumPy dependencies)
- **Database, Auth & Storage:** Supabase (PostgreSQL + Row Level Security + Storage bucket `marketplace-images`)

## Setup & Installation

1. **Install Node dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env.local` and set your Supabase credentials:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - Optional live keys: `WEATHER_API_KEY` (OpenWeatherMap), `GEMINI_API_KEY` or `OPENAI_API_KEY`, `ADMIN_EMAILS`.

3. **Apply Supabase database migration**
   Open your Supabase Dashboard -> **SQL Editor** and run:
   `supabase/migrations/001_initial_schema.sql`

4. **Run Backend & Frontend**
   Terminal 1 (Backend):
   ```bash
   npm run server
   ```
   Terminal 2 (Frontend):
   ```bash
   npm run dev
   ```

5. **Run Verification & Tests**
   - Lint: `npm run lint`
   - Production build: `npm run build`
   - Backend API smoke suite: `node scripts/test_api.mjs`
   - Dataset audit: `py -3.12 scripts/inspect_datasets.py`

## Documentation
- [Dataset Documentation](DATASET_DOCUMENTATION.md)
- [API Documentation](API_DOCUMENTATION.md)
- [Supabase Setup](supabase/README.md)
