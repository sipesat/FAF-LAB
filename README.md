# PACEUP — Your Personal Running Coach

**PACEUP** is a full-stack personal running coach web application built with **React, TypeScript, Tailwind CSS, Express, Recharts, React Hook Form + Zod, and Google Gemini** (with automatic rule-based coaching fallback).

---

## Core Features

1. **Landing Page (`/`)**: Athletic editorial showcase featuring value proposition, interactive schedule preview, core capabilities, and 3-step progression flow.
2. **Personal Running Assessment (`/onboarding`)**: 13-field Zod-validated onboarding form capturing running experience, weekly availability, current mileage, optional 5K/10K PBs, and primary target (`Build Running Habit`, `Improve Stamina`, `Faster 5K`, `Complete 10K`, `Half Marathon`, `Full Marathon`).
3. **Dashboard (`/dashboard`)**: Personal greeting, today's date, weekly/monthly distance, total duration, average pace, session count, streak, weekly target progress bar, next scheduled workout, latest activity, Recharts weekly/monthly mileage graph, and rotating motivation quotes.
4. **AI Running Coach (`/coach`)**: Server-side `/api/coach` endpoint using `@google/genai` (`gemini-4-hydrogen`) with automatic rule-based coaching fallback when `GEMINI_API_KEY` is unset, plus strict non-diagnostic medical safety guardrails.
5. **Personalized Training Plan (`/training-plan`)**: Generates 4–16 week periodized schedules across `Easy Run`, `Long Run`, `Tempo Run`, `Interval Training`, `Recovery Run`, `Rest Day`, `Fartlek`, and `Race Simulation` with warm-up/cool-down protocols and completion tracking.
6. **Training Calendar (`/calendar`)**: Monthly grid and weekly agenda view displaying planned workouts and logged runs with an interactive day inspector.
7. **Running Pace Calculator (`/pace-calculator`)**: Calculates average pace (`min/km`), speed (`km/h`), Riegel race finish predictions (`5K`, `10K`, `Half Marathon`, `Marathon`), and 5 calibrated training pace zones.
8. **Run Tracker / Running Log (`/activity`)**: Full CRUD manual run logger with automatic pace calculation, table/card views, search/type filtering, edit modal, and delete controls.
9. **Performance Analytics (`/analytics`)**: Interactive Recharts charts (Pace Progression, Weekly Mileage, Monthly Mileage, Distance Distribution), Personal Bests, timeframe filters (`7d`, `30d`, `3m`, `6m`, `1y`), and automated data-driven insights.
10. **Recovery & Wellness (`/recovery`)**: Sleep duration, fatigue, muscle soreness, mood, and rest day check-in log with readiness guidance.
11. **Achievement Center (`/achievements`)**: Dynamic Level, XP, streak badges, distance milestones, consistency badges, and monthly challenges.
12. **Settings (`/settings`)**: Theme switcher (`dark` / `light`), weekly distance target override, JSON export backup, optional Supabase cloud sync, and data reset.

---

## Project Structure

```text
├── api/coach.ts                  # Vercel Serverless Function for AI Coach
├── server.ts                     # Express + Vite server (port 3000)
├── src/
│   ├── components/
│   │   ├── layout/AppShell.tsx   # Desktop sidebar + mobile bottom navigation
│   │   └── ui/                   # Shadcn-style accessible primitives
│   ├── hooks/usePaceUpStore.tsx  # LocalStorage + optional Supabase reactive store
│   ├── lib/
│   │   ├── assets.ts             # Generated running photography paths
│   │   ├── supabase.ts           # Optional Supabase client & sync helper
│   │   └── utils.ts              # Tailwind class merge helper
│   ├── pages/                    # All 12 application routes
│   ├── types/running.ts          # TypeScript domain models
│   └── utils/
│       ├── analytics.ts          # Real metrics, PBs, insights & achievements
│       ├── coachFallback.ts      # Rule-based coach & medical safety detector
│       ├── pace.ts               # Pace, speed, Riegel & 5-zone math
│       └── trainingGenerator.ts  # Periodized progressive plan builder
├── vercel.json                   # Vercel SPA & API rewrite rules
└── .env.example                  # Environment variables template
```

---

## Running Locally

### 1. Prerequisites
- **Node.js 20+** and **npm 10+**

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables (Optional)
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
- `GEMINI_API_KEY`: Optional server-side key for Gemini AI coaching (falls back gracefully to the built-in rule-based running coach if omitted).
- `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY`: Optional Supabase cloud snapshot storage (defaults automatically to `localStorage`).

### 4. Start Development Server
```bash
npm run dev
```
Open `http://localhost:3000`.

### 5. Build & Type-Check
```bash
npm run lint
npm run build
```

---

## Optional Supabase Database Setup

If you want to enable optional cloud snapshot syncing from `/settings`, run this SQL in your Supabase SQL Editor:

```sql
create table if not exists public.paceup_athlete_state (
  athlete_key text primary key,
  state_json jsonb not null,
  updated_at timestamptz not null default now()
);
```

Then set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in your `.env` or Vercel Environment Variables.

---

## Deploying to Vercel

1. **Push to GitHub**: Initialize git, commit all files, and push to a GitHub repository.
2. **Import into Vercel**: Go to [vercel.com/new](https://vercel.com/new), click **Import Project**, and select your GitHub repository.
3. **Framework & Build Settings**:
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. **Environment Variables**: In Vercel **Project Settings → Environment Variables**, add:
   - `GEMINI_API_KEY` (optional, kept server-side for `/api/coach`)
   - `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (optional, if using Supabase sync)
5. **Deploy**: Click **Deploy**. `vercel.json` handles SPA routing across all 12 routes and routes `/api/coach` to the serverless handler in `/api/coach.ts`.
6. **Updating After Deployment**: Push new commits to your connected GitHub branch — Vercel automatically rebuilds and deploys every push.
