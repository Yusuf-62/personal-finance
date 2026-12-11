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

The email must already exist as a confirmed user in Supabase Auth. The server does not create new users.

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

Transactions, accounts, and allocations are saved in this browser's local storage and remain available in the same browser. They are not yet synchronized across browsers or devices.


## Finance AI Assistant

The dashboard includes an AI assistant powered by the server-side Google Gen AI SDK (`@google/genai`). It can answer questions using a limited summary of the signed-in user's finance data and prepare transaction drafts from text or JPG/PNG/WebP images. A draft is added to the dashboard only after the user explicitly confirms it.

Configure these server-only Vercel environment variables:

- `GEMINI_API_KEY` — create an API key in Google AI Studio. Never expose it with a `NEXT_PUBLIC_` prefix.
- `GEMINI_MODEL` — optional; defaults to `gemini-3.8-flash`.

The first version keeps chat history in browser memory only and does not persist uploaded images. Images are sent to Gemini for analysis and are not uploaded to Supabase Storage by this feature. The AI request uses the signed-in user's existing `finance_data` row; no service-role key is used. Users must review each draft before it is added to the dashboard.

Do not send passwords, PINs, OTPs, full card numbers, or full bank account numbers to the assistant. Gemini processes prompts and attachments under Google's API data handling terms; review the applicable tier's data-use terms before using real financial records.
