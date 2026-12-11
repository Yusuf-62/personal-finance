# Personal Finance Cloud

A private, responsive personal finance dashboard built with Next.js 15, TypeScript, and Supabase Auth.

## Authentication

The application uses Supabase Auth email/password authentication through `signInWithPassword`. Passwords are verified and managed by Supabase Auth; the application does not store password hashes or issue sessions through the Admin API.

The server also checks the configured `AUTH_EMAIL` allowlist. This keeps the current deployment restricted to one intended account. Public sign-up is not implemented; create or invite the account through Supabase Authentication > Users, then set the matching email in the server-only `AUTH_EMAIL` environment variable.

Configure these Vercel variables for Preview and Production:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
- `AUTH_EMAIL` (the one email permitted to sign in)

A Supabase service-role/secret key is not required by the normal login flow and must not be added to public environment variables.

The app uses Supabase SSR cookies to retain the session, refreshes it in middleware, protects the dashboard, and provides manual logout. Supabase Auth rate limits and password security settings should be configured in the Supabase dashboard before production use.

## Local development

Copy `.env.example` to `.env.local`, fill the Supabase URL, publishable key, and allowed email, then run:

    npm install
    npm run dev

## Checks

    npm run lint
    npm run typecheck
    npm run test
    npm run build

## Data storage migration

The dashboard currently contains legacy JSONB synchronization code and browser Local Storage compatibility logic. The structured database migration is being prepared separately. Do not delete `finance_data` or clear browser Local Storage until the migration has been run and data counts, relationships, and balance calculations have been verified.
