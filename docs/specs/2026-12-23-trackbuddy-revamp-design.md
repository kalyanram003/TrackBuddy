# TrackBuddy v2: personal voice-first planner — design

Date: 2026-12-23 · Status: approved

## 1. Intent

TrackBuddy v1 was a team task tracker (teams, assignments, PDF reports) that nobody used, the author included. v2 turns it into a **personal daily tool that replaces the phone notes app**. You speak or type whatever is on your mind, and it ends up in the right place: a task with a time, a plan for the day, a long-term goal, or a thought filed under the right idea.

The test of success: the author stops opening the notes app because this is faster and better organised.

The old code is preserved on branch `archive/v1-remote-work-tracker`, tag `v1-final`.

## 2. Goals, non-goals, anti-goals

**Goals**
- Capture in seconds, by voice or text, from phone or laptop.
- Voice input turns into structured items (tasks, times, thoughts, goals) and shows a review before saving.
- Tasks: view them, tick them off, give them a time, set a reminder.
- Plan a day by speaking ("tomorrow gym at 7, standup at 10, then finish the report").
- Long-term goals kept separate from daily tasks.
- Custom lists (separate "niches" for different kinds of tasks).
- A Thoughts section: a dated log of thoughts, organised into sections and subsections, where each idea gets its own section with a growing history.
- Reminders at a set time.
- Every voice or text capture is logged, so nothing said is lost.
- A UI that feels premium: layered, animated, interactive, yet simple.

**Non-goals (for v2)**
- App Store or Play Store releases.
- Teams, sharing, assigning tasks to other people. This is a single-person tool; login exists only to protect your data.
- A native home-screen widget (see §4).
- PDF reports from v1.

**Anti-goals (failure even if it "works")**
- Capturing is slower than typing in the notes app.
- Voice input silently saves wrong things, or loses what was said.
- The UI gets cluttered as data grows. It must stay calm with hundreds of items.

## 3. Constraints

- **Backend: Spring Boot**, Java 21, Spring Boot 3.5.x (as in v1), so the author can keep extending it.
- **Platforms:** phone browser (Android and iPhone) and laptop browser. Installable as a PWA ("Add to Home Screen").
- **Same environment variables as v1.** Keep the names exactly as they are, so existing deploy config keeps working: `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `MAILERSEND_API_KEY`, `MAILERSEND_FROM_EMAIL`, `MAILERSEND_FROM_NAME`, `OPENAI_API_KEY`, `OPENAI_API_URL`, `OPENAI_MODEL`, `PORT`. New variables are added only where a feature needs them (§8).
- **The AI provider is OpenRouter.** v1 config points `OPENAI_API_URL` at `https://openrouter.ai/api/v1/chat/completions`, so the voice design must work through OpenRouter's chat completions endpoint. Model `openai/gpt-3.5-turbo` is outdated and gets replaced (§6.2).
- **The database is Postgres on Neon** (the v1 `test` profile, currently the active one). The README's mention of MySQL is out of date.
- **A capture must never be lost.** If an upload or save fails (weak signal, server asleep on a free Render plan, AI error), the capture is kept on the device and retried. The raw transcript is kept even when parsing fails.
- **Secrets never live in committed files.** v1 has real keys committed in `application-dev.properties` and `application-test.properties`, and the GitHub repo is public. v2 reads every secret from environment variables or a git-ignored local file.

## 4. Approaches considered

**Platform**
| Option | Trade-off | Verdict |
|---|---|---|
| **Web app (PWA): React + Vite** | One codebase for phone and laptop, nothing to publish. No native widget; iPhone push works only when installed to the Home Screen (iOS 16.4+). | **Chosen**: the author wants a web version and no store releases. |
| React Native (Expo) | Native widgets and better push, but built for store apps. | Dropped: no app-store launch is planned. |
| Flutter | Strong animation, but a new language, and its web output feels heavy on a laptop. | Dropped. |

**Widget** (my call, since the author left the "how" to me)
- **Chosen:** no native widget in v2. Instead, the app's opening screen *is* the widget: today's tasks, your goals and a big mic button, ready the moment it opens from the Home Screen icon.
- Later option: a small sideloaded Android widget app that reads from the same API. Not possible on iPhone without the App Store.

**Voice to text** (my call)
- **Chosen:** the browser records audio and the backend sends it to an audio-capable model on OpenRouter. One call returns both the transcript and the structured items. This works the same on every device and uses the existing key.
- Dropped: the browser's built-in voice typing (Web Speech API). It's unreliable on iPhone Safari. It may still be used later for a live preview while speaking.
- Dropped: a separate speech-to-text service. It would mean another account and key.

## 5. Product design

### 5.1 Core things in the app

- **List**: a named, coloured bucket for tasks (e.g. Inbox, Work, Home, Health). "Inbox" always exists and receives anything unfiled.
- **Task**: title, optional notes, list, optional date, optional start time and duration, optional reminder time, priority (low/normal/high), done or not (with time completed), optional link to a goal, and where it came from (voice/text).
- **Goal**: a long-term aim. Title, why it matters, optional target date, status (active/achieved/dropped). Tasks can link to a goal, and the goal shows progress from its linked tasks plus manual notes.
- **Thought section**: a tree of sections and subsections, e.g. *Ideas → App ideas → TrackBuddy*. Depth is capped at 3 levels to keep it navigable. An **idea is just a section** with a growing log.
- **Thought entry**: a dated piece of text inside a section, added by voice or typing. A section page shows its entries as a timeline, oldest to newest, with a quick "add to this idea" box at the bottom.
- **Capture**: the log of everything you said or typed into the capture bar. It stores the raw text or transcript, what the AI understood, what you kept, and when. Nothing said is ever thrown away.

My proposals (not yet confirmed by the author): goals linking to tasks, the 3-level cap, the default Inbox list, and turning a thought into a task with one tap.

### 5.2 Screens

Mobile has a bottom tab bar; laptop gets a left sidebar and a wider, multi-column layout.

1. **Today (home, the "widget")**
   - Greeting and date, plus a progress ring for today's tasks.
   - Overdue tasks first (collapsed, with "move to today" in one tap), then a timeline of timed tasks, then today's untimed tasks.
   - A horizontal strip of active goals.
   - A floating **mic button**: hold to talk, or tap to start and stop. There's also a text capture bar.
   - Swipe right on a task to complete it (or tap its circle), swipe left to reschedule.
2. **Lists**: all lists, with counts; open one to see its tasks (upcoming, no date, done).
3. **Goals**: cards for each goal, with progress and linked tasks.
4. **Thoughts**: the section tree; open a section or idea to see its timeline log; mic and text box to add to it directly.
5. **Plan**: a day view (today or tomorrow) with a time grid; see §5.4.
6. **Log**: the capture history, searchable; re-file anything that went to the wrong place.
7. **Settings**: timezone, reminder channels (push and email), morning summary on/off, theme.

Laptop extras: keyboard shortcuts (`n` new capture, `/` search, `space` hold-to-talk while focused).

### 5.3 The voice and text capture flow

1. You hold the mic (or type) from anywhere. While recording, a live waveform shows.
2. The audio uploads to `POST /api/captures` (multipart). Typed text goes to the same endpoint.
3. The backend calls the model with the audio (or text), today's date and time in your timezone, your list names, goal names and thought sections. It asks for strict JSON: the transcript plus an array of items, each one a `task`, `thought` or `goal` with its fields (title, list, date and time, reminder, section path).
4. The app shows a **review sheet**: each item as a card, already filled in, which you can edit, delete, or switch between task, thought and goal. Tap "Save all", or a single item.
5. Saved items appear with an animation in their place. The capture and its result are written to the Log.

Shortcuts: if you start inside a thought section, the default item type is "thought in this section". Possibly later: an "auto-save when confident" setting that skips review for simple captures.

Failure handling: if the upload or AI call fails, the capture (audio and/or text) stays in an on-device outbox (IndexedDB) and shows as "pending" until it goes through. If the AI returns a transcript but no usable items, the transcript is kept as a thought in "Inbox thoughts" so nothing is lost.

### 5.4 Planning a day

- **By voice:** "Plan tomorrow: gym at 7, standup at 10, deep work on the report 11 to 1, call mom in the evening." This becomes timed tasks on tomorrow's time grid, shown for review like any capture.
- **Auto-arrange (later stage):** a "Plan my day" button sends your open, untimed tasks for that day plus the timed ones to the model, which suggests time slots. You drag to adjust, then accept.
- On the Plan screen you drag tasks between slots and resize them to change duration.

### 5.5 Reminders

- Any task can have a reminder time (set by voice, e.g. "remind me at 6", or by hand).
- A Spring `@Scheduled` job runs every minute. It finds due, unsent reminders and sends:
  - **Web Push** (VAPID) to every device you enabled. This works on Android Chrome and laptop browsers, and on iPhone only when installed to the Home Screen.
  - **Email** through MailerSend, as a fallback or by choice in Settings.
- The notification offers "Done" and "Snooze 15 min" actions where the browser supports them.
- Optional **morning summary** (push and/or email): today's tasks and goals.
- All times are stored in UTC, with the user's timezone kept in their profile; "at 6" means 6 in the user's timezone.

### 5.6 Visual direction (approved 2026-12-23)

The approved reference is `docs/design/paper-prototype.html`. The first mockup (dark blue glass) was rejected for looking generated.

- **Concept: paper on a desk.** Each day is a sheet of paper. Today's sheet sits on top of a stack, and tomorrow's sheet peeks out underneath with its task count. Goals, lists and the dock sit on the desk around it.
- **Light and dark are both first-class.**
  - Light: white sheets (`#FFFFFF`) on a grey desk (`#E6E7E9`), ink `#1C1D1F`.
  - Dark: charcoal sheets (`#1C1C1E`) on a near-black desk (`#0F0F10`), ink `#EDEDEF`.
  - Both are neutral; there is no navy or blue tint.
  - The theme follows the system setting, with a manual switch. Switching plays a circular reveal that grows from the button.
- **Accent:** marker yellow (`#FFE45C`), used only as a highlighter swipe: for the task happening now, and for the words the voice capture understood as times.
- **List colours:** soft sage, sky, apricot and lilac, with a lighter version of each for dark mode.
- **Type:** Schibsted Grotesk only. Dates and times are large, heavy numerals. Labels are in sentence case.
- **Signature completion move:**
  1. The circle fills with ink.
  2. A hand-drawn pen line strikes through the title.
  3. The row lifts, peels off and flies into the "Done" pile in the dock, while the list closes the gap.
  4. The pile's counter flips and the progress ring advances.
  5. An "Undo" toast appears.
- **Scroll:** the big date shrinks into a compact header, the week strip folds away, and the sheets underneath drift for depth.
- **Capture layer:** the page dims and a capture sheet slides up with a live waveform. The transcript writes itself, recognised times get the marker swipe, and the items found drop in as cards.
- **Overdue:** shown as an orange tab clipped to the top of today's sheet ("2 left from yesterday"). Tapping it drops the tab and slides those tasks onto today.
- **Restraint:** no gradients as decoration, no glass panels, no uppercase labels. Everything respects reduced motion.

## 6. Technical design

### 6.1 Repository layout

```
TrackBuddy/
  Backend/    Spring Boot (rebuilt in place; v1 code lives on the archive branch)
  Frontend/   React + Vite + TypeScript PWA (replaces the CRA app in place)
  docs/
```

The existing folder names are kept so the history reads as v2 built on top of v1 (and to avoid a case-only rename on this drive).

The repo gets a root `.gitattributes` with `* text=auto eol=lf`. v1 files currently show up as changed only because of CRLF/LF line endings.

### 6.2 Backend

- Java 21, Spring Boot 3.5.x, Spring Web, Spring Data JPA, Spring Security with JWT (reuse v1's approach), Validation, Springdoc (Swagger UI).
- Package `com.kalyan.trackbuddy`, organised by feature: `auth`, `lists`, `tasks`, `goals`, `thoughts`, `captures`, `ai`, `reminders`, `push`, `common`.
- **Database:** Postgres. **Flyway migrations with a fresh schema** replace `ddl-auto=update` (which becomes `validate`). Tests use Testcontainers Postgres, or H2 in Postgres mode if Docker isn't available (builder's call).
- **AI client:** `RestClient` calling `OPENAI_API_URL` (OpenRouter chat completions) with `OPENAI_API_KEY`.
  - `OPENAI_MODEL` is set to a current audio-capable model, e.g. `google/gemini-2.5-flash`.
  - Audio is sent as an `input_audio` content part.
  - The response is requested as JSON matching a fixed schema and validated on the backend.
  - The prompt lives in a resource file so it's easy to tune.
- **Audio format:** the browser records 16 kHz mono and encodes WAV on the device, so every browser sends the same format and the server needs no ffmpeg. Max capture length is about 2 minutes.
- **Email:** keep v1's MailerSend integration, rewritten with `RestClient` instead of the outdated `unirest-java`.
- **Web Push:** `nl.martijndwars:web-push` (or an equivalent), with VAPID keys from env.
- Every endpoint is scoped to the logged-in user, even though there's one user.
- Sign-up is open only while no user exists, or when `ALLOW_SIGNUP=true` (my call, so the public URL can't be used by strangers).

### 6.3 API sketch

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/me`, `PATCH /api/me` (timezone, settings) |
| Lists | CRUD `/api/lists` |
| Tasks | CRUD `/api/tasks`; `GET /api/tasks?date=&listId=&status=`; `POST /api/tasks/{id}/complete`, `/uncomplete`, `/snooze` |
| Goals | CRUD `/api/goals`; `GET /api/goals/{id}` includes linked tasks |
| Thoughts | CRUD `/api/thought-sections` (tree); CRUD `/api/thought-sections/{id}/entries`; `POST /api/thoughts/{id}/to-task` |
| Captures | `POST /api/captures` (audio or text) returns transcript and proposed items; `POST /api/captures/{id}/commit` with the edited items; `GET /api/captures` (log) |
| Planning | `POST /api/plan/suggest?date=` (later stage) |
| Push | `GET /api/push/vapid-key`, `POST /api/push/subscribe`, `DELETE /api/push/subscribe` |

### 6.4 Data model (tables)

- `users` (id, email, password_hash, name, timezone, settings jsonb, created_at)
- `task_lists` (id, user_id, name, color, icon, position, is_inbox)
- `tasks` (id, user_id, list_id, goal_id null, title, notes, due_date, start_at, duration_min, remind_at, reminder_sent_at, priority, completed_at, source, capture_id null, created_at, updated_at)
- `goals` (id, user_id, title, why, target_date, status, created_at)
- `thought_sections` (id, user_id, parent_id null, name, position, created_at)
- `thought_entries` (id, user_id, section_id, body, source, capture_id null, created_at)
- `captures` (id, user_id, kind audio|text, transcript, ai_result jsonb, status pending|parsed|committed|failed, error, created_at)
- `push_subscriptions` (id, user_id, endpoint, p256dh, auth, user_agent, created_at)

Audio files aren't stored after parsing; the transcript is kept. (Builder may keep audio temporarily for retries.)

### 6.5 Frontend

- React 18+, Vite, TypeScript, Tailwind CSS, **Motion** (Framer Motion) for animation and gestures, TanStack Query for server data, React Router, `vite-plugin-pwa` for the manifest and service worker, `idb` for the outbox.
- Optimistic updates: ticking a task off feels instant.
- Recording uses an AudioWorklet (or ScriptProcessor fallback) that encodes WAV on the device.
- Push uses the standard Push API plus the service worker, with notification action buttons.

### 6.6 Deployment

- Keep Render: backend as the existing Docker service, frontend as a Render static site (or Vercel/Netlify, builder's call).
- The frontend env var becomes `VITE_API_URL` (Vite's prefix), replacing `REACT_APP_API_URL`.
- Free Render services sleep. The outbox (§5.3) covers the first slow request after waking.

## 7. Build stages

Each stage ends with something usable.

1. **Foundation:** clean repo layout, new backend skeleton (auth, lists, tasks, Flyway), new frontend shell with Today and Lists screens, PWA install, deploy.
2. **Voice and text capture:** a short spike first, to confirm OpenRouter `input_audio` with WAV works with the chosen model, and its cost. Then the capture endpoint, review sheet, Log and outbox.
3. **Thoughts and goals:** section tree, idea timelines, goals with linked tasks, thought-to-task.
4. **Time and reminders:** times on tasks, the Plan screen (time grid, drag), Web Push, email fallback, morning summary.
5. **Planning and polish:** voice day planning, "Plan my day" auto-arrange, motion polish, empty states, search.

Later (not planned): Android widget, recurring tasks, offline editing beyond the capture outbox, calendar sync.

## 8. Environment variables

Kept from v1, same names: `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `MAILERSEND_API_KEY`, `MAILERSEND_FROM_EMAIL`, `MAILERSEND_FROM_NAME`, `OPENAI_API_KEY`, `OPENAI_API_URL`, `OPENAI_MODEL`, `PORT`.

Dropped: `MAIL_USERNAME`, `MAIL_PASSWORD` (the Gmail SMTP path was already replaced by MailerSend).

New: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CORS_ALLOWED_ORIGINS`, `ALLOW_SIGNUP`; frontend `VITE_API_URL`.

For local development, a git-ignored `backend/.env` (or `application-local.properties`) holds the values, with a committed `.env.example` listing the names only.

## 9. Decisions made by the author

- **Database:** reuse the existing Neon database. The old v1 tables (`users`, `task`, `team`, `team_membership`, `otp` and any others v1 created) are dropped by the first Flyway migration, which then creates the v2 schema.
- **Archive:** `archive/v1-remote-work-tracker` and tag `v1-final` are pushed to GitHub.
- **History:** v2 is built on top of the existing repo history, not as a new repo. Commits are authored by the author, written in their own short, lower-case style, with no AI co-author lines.
- **Still to do by the author:** rotate the keys committed in v1 (Neon password, MailerSend key, OpenRouter key, JWT secret), since the repo is public.

## 10. Left to the builder

Exact libraries within the stack above, the component structure, the prompt wording and JSON schema details, the animation specifics (after mockup approval), test strategy details, and the hosting provider for the static frontend.
