# PROJECT FOREVER

Private family memory website built with React, TypeScript, Vite and Supabase.

## Local setup
1. Install Node.js 20+.
2. Run `npm ci`.
3. Copy `.env.example` to `.env` and set the Supabase project URL and public anon key.
4. Run `npm run typecheck`, `npm run lint`, and `npm run build`.

## Important deployment note
The signup hardening migration in `supabase/migrations/20261229180000_harden_signup_flow.sql` must be applied to the existing Supabase project before deploying the matching frontend changes. It does not reset family data or alter RLS policies.

Never commit `.env`, service-role keys, passwords, or family photos.
