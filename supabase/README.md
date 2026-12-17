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

## Email rate limits

Signup confirmation and password-reset emails are sent by Supabase Auth, not this app. Supabase's built-in email provider is limited to **2 emails per hour per project** on every plan, and only sends to authorized team addresses. Repeated signup/reset attempts can hit this limit; upgrading your plan does not raise it.

To raise the limit, configure a custom SMTP provider in **Supabase Dashboard -> Authentication -> SMTP Settings** and verify its sender address and DNS records. Supabase documents a 30 emails/hour limit after SMTP is enabled in the Dashboard; you can then change the email rate limit in **Authentication -> Rate Limits**. Wait for the current limit window to pass before retrying. Disabling email confirmation can avoid confirmation emails during local development, but keep confirmation enabled for production.
