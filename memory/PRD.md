# KidBite — PRD (v2)

## Overview
KidBite is an Expo React Native mobile/PWA for parents to track baby meals, introduce solids safely, monitor allergens, get age-appropriate meal plans, and learn along the way. Offline-ready architecture with MongoDB backend.

## Tech Stack
- **Backend**: FastAPI + MongoDB (Motor) + JWT Bearer + bcrypt
- **Frontend**: Expo Router (SDK 54), Nunito 400–900, expo-secure-store (native) / AsyncStorage (web), axios, date-fns
- **Design**: Sophisticated Playful — Charcoal #171e19 / Red #ca0013 / Sage #b7c6c2 / Off-white #eeebe3, 40px main radius

## Core Features (v2)
1. **JWT auth** — admin auto-seeded (`admin@kidbite.com` / `admin123`)
2. **Extended 3-step registration** — (email/password → baby info + parent phone → known allergens multi-select)
3. **Onboarding-aware food filter** — age-ready filter (default ON) based on `baby_age_months`
4. **40 seeded foods** with nutrition, serving tips, allergen flags
5. **Meal logging with 5 slots** — early_morning (07:00), breakfast (09:00), lunch (12:30), evening_snack (16:00), dinner (19:00). Submit updates home instantly.
6. **In-app meal-time banner** — shows "Up next" card 30m before / 60m after each slot.
7. **Age-based weekly diet plan templates** (6-8m, 9-11m, 12m+) — tap USE to save as your own customizable plan.
8. **Automatic allergen tracking** with worst-severity escalation.
9. **Rich home analytics** — progress hero (slots done / calories), macros bars (protein/carbs/fat vs age-based targets), week calorie bar chart, articles carousel.
10. **Dedicated Learn tab** — 4 curated guides (First Meal, Quantity, Common Mistakes, Responsive Feeding) with filter chips.
11. **First-run coachmarks** — 4 tips stored in AsyncStorage; "?" button re-opens each.
12. **One-off meal plans + shopping list aggregator** (unchanged).
13. **Extended profile** — baby info + parent_email, parent_phone, known_allergens (9 options).

## New Data Models
- `users` adds: `parent_email`, `parent_phone`, `known_allergens[]`, `onboarded`
- `meal_logs` adds: `meal_slot`
- `user_plans` (new) — user_id, plan (7-day x 5-slot food_ids)

## New API (all under `/api`)
- `GET /weekly-plan/template` — age-appropriate 7-day x 5-slot template, foods hydrated
- `GET/PUT /my-weekly-plan` — user's saved custom plan (raw ids + hydrated)
- `GET /stats/today-nutrition` — calories/macros + age-based targets + slots_completed + meals_logged
- `GET /stats/week-nutrition` — last-7-days bar chart data

## Screens
- `/login`, `/register` (3-step)
- `(tabs)`: Home, Foods, Learn, Plan + center FAB → log-meal
- `/log-meal` — with meal-slot selector + age filter
- `/profile` — extended fields + 9 allergen chips
- `/weekly-plan` — template / custom toggle, day picker, 5 slot cards
- `/article/[id]`, `/food/[id]`, `/allergens`, `/shopping`, `/plan-meal` (unchanged)

## Test Credentials
See `/app/memory/test_credentials.md` — `admin@kidbite.com` / `admin123`.

## Out of Scope (v2)
- Native push notifications (planned — uses expo-notifications on device build)
- Editing individual meal slots inside weekly-plan (today: reset-to-template or override via one-off meal-plans)
- Pediatrician export, growth charts
