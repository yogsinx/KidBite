# BabyBites — PRD

## Overview
BabyBites is an Expo React Native mobile/PWA app for parents to track baby meals, introduce solids safely, monitor allergen reactions, plan upcoming meals, and auto-generate shopping lists. Offline-first architecture with cloud sync via MongoDB.

## Tech Stack
- **Backend**: FastAPI + MongoDB (Motor) + JWT Bearer auth + bcrypt
- **Frontend**: Expo Router (SDK 54), Nunito Google Fonts, expo-secure-store (native) / AsyncStorage (web), axios
- **Design**: Charcoal #171e19 / Vibrant Red #ca0013 / Sage #b7c6c2 / Off-White #eeebe3, 40px card radius, Nunito Black headlines

## Core Features
1. **JWT Auth** — register (email + password + baby details), login, profile update, logout. Admin seeded on startup.
2. **Food Explorer** — 40 seeded foods (fruits, veggies, grains, proteins, dairy, 10 common allergens) with emoji, nutrition, serving tips, age-ready.
3. **Meal Logging** — pick foods, portion (S/M/L), texture (puree/mashed/soft/finger), reaction (none/mild/moderate/severe), notes. FAB accessible from every tab.
4. **Automatic Allergen Tracking** — logging a food where `is_common_allergen=true` auto-creates/updates an entry in Allergen_Tracker with worst-severity escalation.
5. **Meal Planner** — schedule breakfast/lunch/dinner/snack by date, one-tap convert-to-log (plan is deleted).
6. **Shopping List** — aggregates food_ids across upcoming plans with count + source plan IDs.
7. **Chronological Timeline** — home shows meals filtered by selected day with stats (total / today / allergens tracked).

## Data Models (MongoDB)
- `users` — id, email (unique index), password_hash, baby_name, baby_age_months, role
- `foods` — id, name, emoji, category, nutritional_info, serving_tips, is_common_allergen, age_ready_months (seeded)
- `meal_logs` — id, user_id, timestamp, portion_size, texture, notes, reaction_type, food_ids
- `allergen_tracker` — id, user_id, food_id, first_introduced_date, times_introduced, reaction_severity
- `meal_plans` — id, user_id, scheduled_date, meal_type, notes, food_ids

## API (all prefixed `/api`)
- Auth: `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`, `PATCH /auth/profile`
- Foods: `GET /foods?q&category&allergen`, `GET /foods/{id}`
- Meal logs: `POST /meal-logs`, `GET /meal-logs?date`, `DELETE /meal-logs/{id}`, `GET /meal-logs/stats/summary`
- Allergen tracker: `GET /allergen-tracker`, `PATCH /allergen-tracker/{id}`
- Meal plans: `POST/GET/DELETE /meal-plans`, `POST /meal-plans/{id}/convert`
- Shopping list: `GET /shopping-list`

## Screens
- `/login`, `/register`
- `(tabs)` with floating pill nav: Home, Foods, Plan, Profile + red center FAB
- Modals: `/log-meal`, `/plan-meal`
- Sub-screens: `/food/[id]`, `/allergens`, `/shopping`

## Test Credentials
See `/app/memory/test_credentials.md`. Admin: `admin@babybites.com` / `admin123`.

## Out of Scope (v1)
- Offline-only mode / SQLite (chose MongoDB cloud sync for preview)
- Push notifications / sharing
- Growth charts and pediatrician export
