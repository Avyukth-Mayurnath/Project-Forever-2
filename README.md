# PROJECT FOREVER

A private family museum built with React, TypeScript, Vite, Tailwind CSS and Supabase.

The experience is organized into six family-facing spaces:

- **Museum** — photographs, collections, timelines and family memories.
- **Amma & Appa** — letters and tributes.
- **Hall of Fame** — family awards, stories and traditions.
- **Future Wing** — shared goals and plans.
- **Lounge** — family chat, forum, polls, challenges and a memory wall.
- **Forever Room** — a final family letter.

The administrator area is separate and restricted to family admins.

## Local setup

1. Install Node.js 22.12+ (or Node.js 20.19+).
2. Install dependencies with `npm ci`.
3. Copy `.env.example` to `.env`.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the project's URL and **public anon/publishable key**.
5. Run `npm run dev` and open the local URL shown by Vite.

Never put a Supabase service-role key, database password, or other secret in a `VITE_*` variable. Vite exposes those values to every browser visitor.

## Existing Supabase project

The frontend expects the existing family database and its migrations. Do not reset the database or rerun the initial schema against a live family project.

Before deploying the matching signup frontend, apply the pending migrations in order:

1. `20261229180000_harden_signup_flow.sql`
2. `20261229200000_restrict_cross_family_replies_and_votes.sql`
3. `20261229210000_drop_legacy_member_profile_rpc.sql`

The second migration only tightens row-level-security policies for forum replies, poll votes, announcements and reactions. The third removes an obsolete profile-creation function that accepted a caller-selected family ID; the current signup flow uses invite-code validation instead. These migrations do not delete or rewrite family content.

**Important signup configuration:** the current username-only signup flow expects Supabase to return an active session immediately after account creation. Supabase Email confirmation must therefore be disabled for this private username-based flow unless signup is redesigned to support confirmation. If signup reports that an account was created without a session, do not repeatedly retry with new usernames; first inspect the incomplete auth account and the project's confirmation setting.

The username lookup RPC is part of the current username-based login design. It returns the synthetic internal auth email associated with a username; it does not return a family's personal email address. Treat the endpoint as a login identifier lookup, not as a privacy boundary or rate limiter.

## Quality checks

Run these before release:

```bash
npm ci
npm run typecheck
npm run lint
npm run build
```

GitHub Actions runs the same checks on pushes and pull requests. It does not deploy the site or apply database migrations.

## Family content and privacy

- Keep family photos and private content out of Git.
- Never commit `.env`, passwords, access tokens or service-role keys.
- The browser setup screen accepts only a public Supabase key and stores it in that browser's local storage.
- Row-level security is required for every family table. Do not weaken or bypass RLS to make a screen work.
- Sample rows are marked in the interface. Replace them with real family content only from the administrator area after the database and sign-in flow have been verified.

## Release checklist

- [ ] Confirm the production Supabase URL and public key are configured in the host environment.
- [ ] Review and apply the two pending migrations to the existing database, in order.
- [ ] Verify the Email confirmation setting matches the signup flow.
- [ ] Test first-admin creation and invite-code joining with test accounts.
- [ ] Test family isolation for memories, replies, polls, chat and profile access.
- [ ] Upload a small test photo and confirm it loads only for signed-in family members.
- [ ] Confirm the administrator can approve a memory and manage family content.
- [ ] Review the live site on desktop, tablet and mobile before sharing the family link.

A passing frontend build is not proof that the live database, authentication settings or production deployment are correct.
