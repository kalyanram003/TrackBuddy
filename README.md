# TrackBuddy

My daily planner. It replaces my notes app for tasks, lists and (soon) thoughts and goals.

Each day is a sheet of paper. Today's sheet sits on top with tomorrow peeking under it. Tick a task and it gets struck through and flies into the Done pile. It works on phone and laptop and installs like an app (PWA), in light and dark.

The old team task tracker (v1) lives on the `archive/v1-remote-work-tracker` branch and the `v1-final` tag.

## What works now (stage 1)

- Login. Only the first account can sign up, after that signup is closed
- Today: schedule with times, anytime tasks, tasks left from earlier days, quick add, edit sheet, swipe left to move to tomorrow
- Lists with colours. Deleting a list moves its tasks to Inbox
- "Today" follows your timezone (set in Settings)

Coming next: voice capture, thoughts and goals, reminders, day planning. See `docs/specs/`.

## Stack

- `Backend/` Spring Boot 3.5, Java 21, PostgreSQL (Neon), Flyway, JWT
- `Frontend/` Vite, React 19, TypeScript, Tailwind v4, motion, TanStack Query, vite-plugin-pwa

## Run locally

Backend (needs Java 21 and a Postgres database):

```bash
cd Backend
cp .env.example .env   # fill in the values
./mvnw spring-boot:run
```

Frontend:

```bash
cd Frontend
cp .env.example .env   # VITE_API_URL=http://localhost:8080
npm install
npm run dev
```

Tests: `./mvnw test` in `Backend` (uses Testcontainers, needs Docker) and `npm test` in `Frontend`.

## Env vars

Backend: `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `PORT`, `CORS_ALLOWED_ORIGINS`, `ALLOW_SIGNUP`, `OPENAI_API_KEY`, `OPENAI_API_URL`, `OPENAI_MODEL`, `MAILERSEND_API_KEY`, `MAILERSEND_FROM_EMAIL`, `MAILERSEND_FROM_NAME`

Frontend: `VITE_API_URL`

## Deploy

`render.yaml` sets up both services on Render. Secrets are entered in the Render dashboard.
