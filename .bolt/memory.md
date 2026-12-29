# Project memory

## Product intent & audience

- "PROJECT FOREVER": museum-style family web app (Vite + React) backed by Supabase; real end users (family members of varying tech skill) log in via a published Bolt site.
- Owner relies on the Bolt dashboard workflow (database icon → Connection settings) to supply project URL and public anon key; `.env` values are managed by Bolt, not the user.

## Brand personality & voice

- Friendly, trustworthy, transparent; failure states are "branded" and calm, not alarming.
- Honest status reporting is valued: never claim a database connection, fix, or auth behavior is verified without confirmation; never pretend auth works if the backend doesn't support it.

## Visual design & UX direction

- Established aesthetic: gold-on-navy; all auth screens (sign-in, first-run admin setup, invite-code joining) must match this existing design.
- Setup/fallback screens must be friendly and branded — a missing-configuration state must never render a black screen (root cause of a past outage: uncaught boot error when no DB address existed).
- Fallback setup screen is a one-time guided flow with placeholder hints (no real values) and instructions pointing to the Bolt dashboard as the supported source for connection info.
- Visible identity throughout the app is the `@username` (site header, lounge chat, forum posts/replies, memory wall).

## Decisions, constraints & rationale

- **Username-based sign-in (replaced email sign-in)**: Supabase auth requires an email internally, so each username maps deterministically to a private, synthetic internal address (e.g. `pf.<name>.<n>@users.project-forever.internal`) the app constructs; passwords go through Supabase's real auth system and are never stored in app tables or shown to users.
- Usernames: 3–24 chars (letters, numbers, dot, underscore), unique enforced at the database level; `username` column is nullable so old accounts/sessions keep working.
- Three auth paths on one screen: first-run administrator setup (first account becomes admin, picks username), invite-code joining (relative enters family invite code, picks unique username + password), and returning sign-in.
- Admin "Family Access" tab shows member usernames and can set/change them via a `set_my_username` security-definer DB function; members can claim a username only if missing. Roles/permissions otherwise unchanged.
- Sign-up flow briefly sets a random temporary password then immediately replaces it with the member's chosen one; email confirmation is off. Email-based password resets are not possible for internal addresses — resets would be manual via admin.
- Supabase connection values (URL + public anon key) live only in browser local storage via the fallback setup screen; never logged or sent elsewhere.
- Setup screen validates the pasted key's JWT role claim and accepts only `anon` role keys; service-role keys refused with a clear message.
- Debug-only artifacts must be removed before finalizing (temporary edge functions, debug-only HTTP extension); tables, records, and RLS policies untouched.
- Full setup + login flow must be tested end to end before declaring the site fixed; live Supabase connections cannot be tested from the sandbox, so republishing from Bolt is required for verification.
- Publishing to the live site requires the Bolt Publish action; local builds/typechecks passing does not mean the live site is updated. Owner prefers to control publication timing explicitly (username migration awaits a single final publish).

## Open questions & assumptions

- Has the user republished since the username migration? Live behavior unconfirmed.
- Whether the Bolt environment auto-fills DB credentials into `.env` on next publish — if not, the fallback setup screen is the recovery path.
- Assumes no service-role key or other secret was ever committed to the bundle; re-verify if the auth flow changes.
- Assumes no legacy email-based accounts exist (profiles table was empty at migration time); if real accounts appear, a username backfill + one-time username confirmation flow would be needed.