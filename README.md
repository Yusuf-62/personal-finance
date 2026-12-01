# Personal Finance Cloud

A private, responsive personal finance dashboard built with Next.js, TypeScript, and a dark fintech-inspired UI.

## Current starter

- Responsive dashboard for desktop and mobile
- Overview cards for savings, spendable money, planned funds, and bills
- Transaction history with search
- Add transaction form with Income, Expense, Allocation, and an `Other` category
- Example account summaries

> Dashboard values and transactions are currently demo data held in client state. They are not persisted and are not connected to Supabase yet.

## Stack

- Next.js 15
- React 19
- TypeScript
- Lucide React

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Checks

```bash
npm run lint
npm run typecheck
npm run test
```

Supabase integration, private device access, persistent transaction storage, allocation ledger, and automated backups are planned next.