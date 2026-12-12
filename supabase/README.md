# Supabase Setup Guide for Gram Sathi AI

1. Open your Supabase project dashboard -> **SQL Editor**.
2. Copy and execute `supabase/migrations/001_initial_schema.sql`.
3. Copy and execute `supabase/migrations/002_local_services_and_trilingual.sql`.
4. These scripts create:
   - `profiles` (with automatic creation trigger on `auth.users` signup, trilingual `en/kn/hi` preference, and `is_admin()` helper)
   - `complaints` & `complaint_status_history` (with private RLS + `track_complaint_status` & `get_complaint_analytics` RPCs)
   - `marketplace_listings` & `marketplace_inquiries`
   - `local_services` (15-category rural service provider directory with RLS)
   - `job_profiles` & `saved_jobs`
   - `saved_schemes` & `saved_scholarships`
   - `assistant_conversations`
   - Storage bucket `marketplace-images` with owner-scoped upload/delete policies.
5. To grant administrator access to a registered user, run in SQL Editor:
   ```sql
   update public.profiles
   set role = 'admin'
   where id = '<USER_UUID_FROM_AUTH_USERS>';
   ```
   Alternatively, set `ADMIN_EMAILS=admin@example.com` in `.env.local` for backend admin verification.
