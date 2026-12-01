# Personal Finance Cloud

A private, responsive personal finance dashboard built with Next.js 15, TypeScript, and Supabase Auth.

## Authentication setup

The app has no registration page. Login uses a one-time Supabase Magic Link sent to the single email in the server-only `AUTH_EMAIL` variable. The API only requests a link for that allowlisted email and sets `shouldCreateUser: false`, so login does not create accounts. Passwords and service-role keys are not stored in this repository or exposed to the browser.

1. Keep the existing confirmed Supabase Auth user for the permitted email and disable new user sign-ups.
2. In Supabase **Authentication → URL Configuration**, set the Site URL to `https://penggunaan-saya.vercel.app` and add `https://penggunaan-saya.vercel.app/auth/callback` to Redirect URLs. Add the active Vercel Preview callback URL only if Preview testing is needed.
3. Configure `AUTH_EMAIL` in Vercel for Preview and Production with the one permitted Auth email. Keep the Supabase URL and publishable key in their existing variables.
4. Configure the Supabase Magic Link email template to link back to the allowed callback URL, then redeploy.

The app uses Supabase SSR cookies to keep the session in the same browser, refreshes it in middleware, protects the dashboard, and provides manual logout. Clearing browser site data or using another browser/device requires signing in again.

Do not add a service-role/secret key to the app. The publishable key is safe for browser use because data access is governed by Supabase RLS.

## Local development

Copy `.env.example` to `.env.local`, fill the Supabase URL, publishable key, and `AUTH_EMAIL`, then run:

    npm install
    npm run dev

## Checks

    npm run lint
    npm run typecheck
    npm run test
    npm run build

The financial dashboard still uses demo data in client state; database-backed transactions and accounts are separate future work.
