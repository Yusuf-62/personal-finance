# Personal Finance Cloud

A private, responsive personal finance dashboard built with Next.js 15, TypeScript, and Supabase Auth.

## Authentication setup

The app has no registration page. The login ID is mapped on the server to one fixed Supabase Auth email; passwords are checked by Supabase Auth and are never stored in this repository or sent to client-side source.

1. In Supabase Auth settings, disable new user sign-ups.
2. Create one confirmed email/password Auth user in the Supabase dashboard. Use the email you will place in the server-only AUTH_EMAIL setting, and set its password there.
3. Configure these Vercel variables for Production and Preview:
   - NEXT_PUBLIC_SUPABASE_URL
   - NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or the legacy NEXT_PUBLIC_SUPABASE_ANON_KEY)
   - AUTH_USERNAME (the ID shown on the login form)
   - AUTH_EMAIL (the fixed Auth user's technical email; it is not shown in the browser)
4. Redeploy after setting the variables.

The app uses Supabase SSR cookies to keep the session on the same browser, refreshes it in middleware, protects the dashboard, and provides a manual logout. Clearing browser site data or using a different browser/device requires signing in again. Supabase Auth applies its own password rate limits.

Do not add a service-role/secret key to the app. The publishable key is safe for browser use because data access is governed by Supabase RLS.

## Local development

Copy .env.example to .env.local, fill the values above, then run:

    npm install
    npm run dev

## Checks

    npm run lint
    npm run typecheck
    npm run test
    npm run build

The financial dashboard still uses demo data in client state; database-backed transactions and accounts are separate future work.
