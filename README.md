# Personal Finance Cloud

A private, responsive personal finance dashboard built with Next.js 15, TypeScript, and Supabase Auth.

## Authentication setup

The login form accepts only the single address configured in the server-only `AUTH_EMAIL`. The server uses Supabase Auth's admin API to create a session for that existing user, then verifies it with the publishable client and stores the session in SSR cookies. No password or email link is required.

This is intentionally a low-friction, weak access model: anyone who knows the allowed email can enter the dashboard. Do not use this for sensitive production financial data. The service-role key must remain server-only in Vercel and must never be committed or exposed to the browser.

Configure these Vercel variables for Preview and Production:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
- `AUTH_EMAIL` (the single allowed Supabase Auth user)
- `SUPABASE_SERVICE_ROLE_KEY` (server-only; never prefix with `NEXT_PUBLIC_`)

The email must already exist as a confirmed user in Supabase Auth. The app disables sign-up by setting `shouldCreateUser: false` where applicable and does not create new users.

The app uses Supabase SSR cookies to retain the session in the same browser, refreshes it in middleware, protects the dashboard, and provides manual logout.

## Local development

Copy `.env.example` to `.env.local`, fill the Supabase URL, publishable key, allowed email, and server-only service-role key, then run:

    npm install
    npm run dev

## Checks

    npm run lint
    npm run typecheck
    npm run test
    npm run build

The financial dashboard still uses demo data in client state; database-backed transactions and accounts are separate future work.
