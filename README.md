# 2027 Job Application Tracker

Full-stack job application and interview tracker built with **Next.js, TypeScript, Prisma, PostgreSQL (Neon), Tailwind CSS, and Vitest**.

**Live Demo:** https://job-tracker-phi-rust.vercel.app

## Features
- **Authentication & Security:** Signup/login with `bcryptjs` password hashing, `httpOnly` JWT session cookies (`jose`), 5-minute password-reset tokens (SHA-256 hashed), and escalating rate limiting (15 min → 1 hour lockout).
- **Full CRUD REST API:** Protected endpoints (`/api/applications`, `/api/applications/[id]`) with **Zod** validation and per-user ownership checks.
- **Interactive Dashboard:** Summary counters, status filter tabs, search by company/role/location, inline notes editing, and CSV export.
- **Automated Testing & CI:** **Vitest** unit & mocked API route tests running automatically via **GitHub Actions** on every push.

## Tech Stack
- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS
- **Backend & DB:** Next.js Route Handlers, Prisma ORM, PostgreSQL (Neon), Zod
- **Auth & Security:** `bcryptjs`, `jose` (JWT), `httpOnly` cookies, Resend email API
- **Testing & CI:** Vitest, GitHub Actions, Vercel

## Local Setup
1. `npm install --legacy-peer-deps`
2. Copy `.env.example` to `.env` and add `DATABASE_URL` and `JWT_SECRET`
3. `npx prisma contract emit && npx prisma db update`
4. `npm test`
5. `npm run dev`