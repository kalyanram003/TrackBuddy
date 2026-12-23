# TrackBuddy v2 Stage 1 (Foundation) Implementation Plan


**Goal:** Replace the v1 team tracker with the v2 foundation: a Spring Boot API (auth, lists, tasks) on a fresh Neon schema, and a React PWA with the Today and Lists screens, installable on a phone and deployed.

**Architecture:** `Backend/` is rebuilt in place as a feature-packaged Spring Boot app (`com.kalyan.trackbuddy`), with Flyway owning the schema and stateless JWT auth. `Frontend/` is replaced in place by a Vite + React + TypeScript PWA that talks to the API through one small fetch client and TanStack Query. Stage 1 has no AI, reminders, goals or thoughts. Those are stages 2 to 4.

**Tech Stack:** Java 21, Spring Boot 3.5.x (latest patch), Spring Web, Data JPA, Security, Validation, Flyway (+ `flyway-database-postgresql`), PostgreSQL driver, jjwt 0.12.x, springdoc-openapi 2.8.x, Testcontainers (Postgres) + `spring-boot-testcontainers`. Frontend: Vite, React 18+, TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`), `motion` (import from `motion/react`), `@tanstack/react-query`, `react-router-dom`, `vite-plugin-pwa`, Vitest + Testing Library.

**Spec:** `docs/specs/2026-12-23-trackbuddy-revamp-design.md`

## Global Constraints

- Env var names stay exactly: `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `MAILERSEND_API_KEY`, `MAILERSEND_FROM_EMAIL`, `MAILERSEND_FROM_NAME`, `OPENAI_API_KEY`, `OPENAI_API_URL`, `OPENAI_MODEL`, `PORT`. New in this stage: `CORS_ALLOWED_ORIGINS`, `ALLOW_SIGNUP`, frontend `VITE_API_URL`.
- No secret values in any committed file. Local values live in git-ignored `Backend/.env` (loaded by `spring.config.import=optional:file:.env[.properties]`), and the committed `Backend/.env.example` lists names only.
- Flyway owns the schema: `spring.jpa.hibernate.ddl-auto=validate`.
- Times: `start_at` stored as `timestamptz` (Java `Instant`); `due_date` is a `date` (Java `LocalDate`) meaning a day in the user's timezone; user timezone is an IANA id, default `Asia/Kolkata`.
- Every query is scoped to the authenticated user. Another user's id returns **404**, never 403 or the data.
- API base path `/api`. Errors are RFC 7807 `ProblemDetail` JSON.
- Commits are authored by the repo's git user, with short lower-case messages in the author's own style. Use the messages given in each task, and add no co-author or AI lines.
- Folder names stay `Backend/` and `Frontend/`.
- UI follows the approved paper prototype `docs/design/paper-prototype.html` and spec §5.6: light and dark themes, a paper-sheet stack, marker-yellow accent, Schibsted Grotesk, and the ink-strike-and-peel completion. Port its CSS tokens and motion; keep reduced motion working.

## Review Focus

1. **Day boundary:** a task due "today" for a user in `Asia/Kolkata` at 00:30 IST (still the previous day in UTC) must show in today's list. "Today" is always computed in the user's timezone, on both server and client. Test: Task 4 `todayUsesUserTimezone`.
2. **Second sign-up on a public URL:** once one user exists and `ALLOW_SIGNUP` is not `true`, register returns 403. Test: Task 2 `registerRejectedWhenUserExists`.
3. **Reaching other users' data by id:** GET, PATCH or DELETE on another user's list or task returns 404. Tests: Task 3 `otherUsersListIs404`, Task 4 `otherUsersTaskIs404`.
4. **Deleting a list that has tasks:** its tasks move to Inbox, nothing is lost, and Inbox itself can't be deleted (409). Tests: Task 3 `deleteListMovesTasksToInbox`, `inboxCannotBeDeleted`.
5. **Expired or invalid token on the phone:** the API returns 401, and the app clears the token and goes to login instead of showing a broken screen. Test: Task 7 `clearsTokenAndRedirectsOn401`.

---

### Task 1: Clean slate and v2 backend skeleton on the fresh schema

**Files:**
- Create: `.gitattributes` (`* text=auto eol=lf`, plus `*.cmd text eol=crlf`, `mvnw text eol=lf`)
- Delete: everything under `Backend/src/` from v1, `Backend/src/main/resources/data.sql`, `application-{dev,test,prod}.properties`
- Modify: `Backend/pom.xml` (artifactId `trackbuddy`, name `TrackBuddy`; drop itextpdf, unirest, h2, mail; add the deps from Tech Stack)
- Modify: `Backend/Dockerfile` (`EXPOSE 8080`, keep the two-stage build)
- Modify: `Backend/.gitignore` (add `.env`)
- Create: `Backend/.env.example`
- Create: `Backend/src/main/java/com/kalyan/trackbuddy/TrackBuddyApplication.java`
- Create: `Backend/src/main/resources/application.properties`
- Create: `Backend/src/main/resources/db/migration/V1__fresh_schema.sql`
- Test: `Backend/src/test/java/com/kalyan/trackbuddy/TestcontainersConfig.java`, `.../SchemaTest.java`

**Interfaces:**
- Produces: tables `users(id bigserial pk, email text unique not null, password_hash text not null, name text, timezone text not null default 'Asia/Kolkata', created_at timestamptz not null default now())`, `task_lists(id bigserial pk, user_id fk not null, name text not null, color text not null, icon text, position int not null, is_inbox boolean not null default false)`, `tasks(id bigserial pk, user_id fk not null, list_id fk not null, title varchar(500) not null, notes text, due_date date, start_at timestamptz, duration_min int, priority text not null default 'NORMAL', completed_at timestamptz, source text not null default 'TEXT', created_at timestamptz not null default now(), updated_at timestamptz not null default now())`. Add an index on `tasks(user_id, due_date)` and a partial unique index so each user has exactly one inbox.
- Produces: `TestcontainersConfig` (`@TestConfiguration` with a `@ServiceConnection PostgreSQLContainer<?>` on `postgres:16-alpine`), which every later backend test imports.

- [ ] **Step 1:** Run `git add --renormalize . && git status --short | wc -l` after creating `.gitattributes`. Expected: the 87 line-ending-only files no longer show as modified (or show as renormalised only). Run `git diff --cached --ignore-cr-at-eol --stat` and expect no content changes.
- [ ] **Step 2:** Delete the v1 sources and the three profile properties files listed above. They hold committed secrets, and the archive branch keeps them.
- [ ] **Step 3:** Write `SchemaTest.flywayCreatesV2Tables`. With the context started on Testcontainers, query `information_schema.tables` and assert that `users`, `task_lists` and `tasks` exist, and that `team` and `otp` do not.
- [ ] **Step 4:** Run `cd Backend && ./mvnw test -Dtest=SchemaTest`. Expected: FAIL (no app or migration yet).
- [ ] **Step 5:** Write `application.properties`, which maps env vars: `spring.datasource.url=${DB_URL}`, `...username=${DB_USERNAME}`, `...password=${DB_PASSWORD}`, `server.port=${PORT:8080}`, `app.jwt.secret=${JWT_SECRET}`, `app.cors.allowed-origins=${CORS_ALLOWED_ORIGINS:http://localhost:5173}`, `app.signup.allow=${ALLOW_SIGNUP:false}`, keep `openai.*` and `mailersend.*` mapped to their env vars for later stages, `spring.jpa.hibernate.ddl-auto=validate`, `spring.jpa.open-in-view=false`, plus the `.env` import from Global Constraints. Write `.env.example` with every name and empty values.
- [ ] **Step 6:** Write `V1__fresh_schema.sql`. Start with `DROP TABLE IF EXISTS ... CASCADE` for every v1 table: `task`, `team_membership`, `team`, `otp`, `users`, and any other v1 tables that turn up in Neon. Check first by listing tables with `psql "$DB_URL"` or a one-off query, and add any extras to the drop list. Then create the tables above. The drop is approved by the author (spec §9).
- [ ] **Step 7:** Run `./mvnw test -Dtest=SchemaTest`. Expected: PASS.
- [ ] **Step 8:** Run `./mvnw -q package -DskipTests && docker build -t trackbuddy-api Backend`. Expected: build succeeds.
- [ ] **Step 9: Commit**
```bash
git add -A .gitattributes Backend
git commit -m "removed old team tracker code and started v2 backend with fresh schema"
```

### Task 2: Auth (register, login, JWT, me)

**Files:**
- Create in `Backend/src/main/java/com/kalyan/trackbuddy/`: `auth/User.java`, `auth/UserRepository.java`, `auth/AuthController.java`, `auth/AuthService.java`, `auth/MeController.java`, `auth/dto/*.java` (records), `common/security/JwtService.java`, `common/security/JwtAuthFilter.java`, `common/security/SecurityConfig.java`, `common/security/CurrentUser.java`, `common/web/ApiExceptionHandler.java`, `common/web/NotFoundException.java`
- Test: `Backend/src/test/java/com/kalyan/trackbuddy/auth/AuthFlowTest.java`

**Interfaces:**
- Produces HTTP:
  - `POST /api/auth/register {email, password(min 8), name, timezone?}` returns `201 {token, user}`.
  - `POST /api/auth/login {email, password}` returns `200 {token, user}`, or 401.
  - `GET /api/me` returns `UserDto {id, email, name, timezone}`.
  - `PATCH /api/me {name?, timezone?}` returns `UserDto`; an invalid IANA zone returns 400.
- Produces Java: `JwtService.issue(long userId): String` (HS256, 30-day expiry, subject = userId) and `JwtService.parseUserId(String token): Optional<Long>`. `CurrentUser.id(): long` reads the id from the SecurityContext and is used by every later controller. `NotFoundException` maps to a 404 ProblemDetail.
- Consumes: Task 1 tables. Task 3's `ListService.createInbox(long userId)` is called on register, so Task 3 adds that call. Until then, register works without it.

- [ ] **Step 1:** Write `AuthFlowTest` (MockMvc + `TestcontainersConfig`) with these tests:
  - `registerThenLoginReturnsToken`
  - `meRequiresToken` (no header returns 401)
  - `registerRejectedWhenUserExists` (second register returns 403 when `app.signup.allow=false`)
  - `wrongPasswordIs401`
  - `patchMeRejectsBadTimezone` (`"Mars/Base"` returns 400)
  - `tamperedTokenIs401`
- [ ] **Step 2:** Run `./mvnw test -Dtest=AuthFlowTest`. Expected: FAIL.
- [ ] **Step 3:** Implement the classes above:
  - BCrypt for passwords.
  - Stateless security; permit `/api/auth/**`, `/swagger-ui/**`, `/v3/api-docs/**` and `OPTIONS /**`; everything else needs authentication.
  - CORS from `app.cors.allowed-origins` (comma-separated).
  - Signup is allowed when `userRepository.count()==0 || app.signup.allow`.
  - Validation errors return 400 ProblemDetail.
- [ ] **Step 4:** Run `./mvnw test -Dtest=AuthFlowTest`. Expected: PASS.
- [ ] **Step 5: Commit**
```bash
git add Backend
git commit -m "added jwt login and register only for first user"
```

### Task 3: Lists

**Files:**
- Create: `lists/TaskList.java`, `lists/TaskListRepository.java`, `lists/ListService.java`, `lists/ListController.java`, `lists/dto/ListDto.java`, `lists/dto/ListRequest.java`
- Modify: `auth/AuthService.java` (call `createInbox` on register)
- Test: `Backend/src/test/java/com/kalyan/trackbuddy/lists/ListApiTest.java`

**Interfaces:**
- Produces HTTP:
  - `GET /api/lists` returns `ListDto[] {id, name, color, icon, position, inbox, openCount}`, sorted by position with Inbox first.
  - `POST /api/lists {name(1..60), color(#RRGGBB), icon?}` returns 201.
  - `PATCH /api/lists/{id}` (name, color, icon, position).
  - `DELETE /api/lists/{id}` returns 204, moves the list's tasks to Inbox, and returns 409 for Inbox.
- Produces Java: `ListService.createInbox(long userId): TaskList` (name `Inbox`, color `#8B93FF`, position 0); `ListService.inboxOf(long userId): TaskList`; `ListService.requireOwned(long userId, long listId): TaskList` (throws `NotFoundException`).

- [ ] **Step 1:** Write `ListApiTest` with these tests:
  - `newUserHasInbox`
  - `createAndRenameList`
  - `otherUsersListIs404` (user B creates a list, user A's PATCH and DELETE return 404; enable signup in this test with `@TestPropertySource(properties="app.signup.allow=true")`)
  - `deleteListMovesTasksToInbox` (insert a task row through the repository)
  - `inboxCannotBeDeleted` (409)
  - `rejectsBadColor` (400)
- [ ] **Step 2:** Run `./mvnw test -Dtest=ListApiTest`. Expected: FAIL.
- [ ] **Step 3:** Implement. `openCount` is the count of tasks with `completed_at is null`.
- [ ] **Step 4:** Run `./mvnw test`. Expected: all PASS.
- [ ] **Step 5: Commit**
```bash
git add Backend
git commit -m "added lists with default inbox"
```

### Task 4: Tasks and the Today query

**Files:**
- Create: `tasks/Task.java`, `tasks/TaskRepository.java`, `tasks/TaskService.java`, `tasks/TaskController.java`, `tasks/Priority.java` (`LOW, NORMAL, HIGH`), `tasks/TaskSource.java` (`TEXT, VOICE`), `tasks/dto/TaskDto.java`, `tasks/dto/TaskRequest.java`, `tasks/dto/TodayDto.java`
- Test: `Backend/src/test/java/com/kalyan/trackbuddy/tasks/TaskApiTest.java`

**Interfaces:**
- Produces HTTP:
  - `POST /api/tasks {title(1..500), notes?, listId?, dueDate?, startAt?, durationMin?, priority?}` returns 201. `listId` defaults to Inbox. When `startAt` is set and `dueDate` isn't, `dueDate` = `startAt`'s date in the user's zone.
  - `PATCH /api/tasks/{id}` (same fields, all optional).
  - `DELETE /api/tasks/{id}` returns 204.
  - `POST /api/tasks/{id}/complete` and `/uncomplete` return `TaskDto`.
  - `GET /api/tasks?listId=&status=open|done|all&date=YYYY-MM-DD` returns `TaskDto[]`.
  - `GET /api/today` returns `TodayDto {date, overdue: TaskDto[], timed: TaskDto[], untimed: TaskDto[], doneToday: int, totalToday: int}`, where:
    - `date` is "today" in the user's zone;
    - `overdue` = open tasks with `dueDate < date`;
    - `timed` = tasks for `date` with `startAt`, sorted by `startAt`;
    - `untimed` = tasks for `date` without `startAt`, open first, then by `createdAt`.
- `TaskDto {id, title, notes, listId, dueDate, startAt, durationMin, priority, completedAt, source, createdAt}`.
- Consumes: `ListService.requireOwned`, `ListService.inboxOf`, `CurrentUser.id()`.

- [ ] **Step 1:** Write `TaskApiTest` with these tests:
  - `createDefaultsToInbox`
  - `startAtSetsDueDateInUserZone` (user zone `Asia/Kolkata`, `startAt=2026-12-23T19:00:00Z` gives `dueDate=2026-12-24`)
  - `todayGroupsOverdueTimedUntimed`
  - `todayUsesUserTimezone` (inject a fixed `Clock` bean at `2026-12-22T19:00:00Z`, which is 00:30 IST on 23 Dec; a task due `2026-12-23` appears in `today`)
  - `completeAndUncomplete`
  - `otherUsersTaskIs404`
  - `blankTitleIs400`
  - `titleOver500Is400`
- [ ] **Step 2:** Run `./mvnw test -Dtest=TaskApiTest`. Expected: FAIL.
- [ ] **Step 3:** Implement. Provide a `Clock` bean (`Clock.systemUTC()`) in `common/TimeConfig.java`, and compute "today" as `LocalDate.now(clock.withZone(ZoneId.of(user.timezone)))`. Tests override the bean.
- [ ] **Step 4:** Run `./mvnw test`. Expected: all PASS.
- [ ] **Step 5:** Run the app against the real Neon DB: create `Backend/.env` from the author's values, then `./mvnw spring-boot:run`. Open `http://localhost:8080/swagger-ui/index.html`. Expected: Flyway logs `V1` applied, the old tables are gone, and you can register, log in and create a task through Swagger.
- [ ] **Step 6: Commit**
```bash
git add Backend
git commit -m "added tasks and today endpoint with timezone"
```

### Task 5: Frontend scaffold and API client

**Files:**
- Delete: all of v1 `Frontend/` except `.gitignore` (CRA app, `SETUP_GUIDE.md`, `.env*`)
- Create: `Frontend/` via `npm create vite@latest . -- --template react-ts` (run in an empty `Frontend/`), then add the deps from Tech Stack
- Create: `Frontend/.env.example` (`VITE_API_URL=http://localhost:8080`), `Frontend/src/lib/api.ts`, `Frontend/src/lib/auth.ts`, `Frontend/src/lib/types.ts`
- Test: `Frontend/src/lib/api.test.ts`

**Interfaces:**
- Produces: `api<T>(path: string, init?: RequestInit): Promise<T>`, which prefixes `import.meta.env.VITE_API_URL`, adds `Authorization: Bearer <token>`, parses JSON, throws `ApiError {status, detail}` on non-2xx, and calls `auth.clear()` and `window.location.assign('/login')` on 401.
- Produces: `auth.get(): string | null`, `auth.set(token: string): void`, `auth.clear(): void` (localStorage key `tb.token`, wrapped in try/catch).
- Produces: TS types mirroring `UserDto`, `ListDto`, `TaskDto`, `TodayDto` from Tasks 2 to 4, with the same field names.

- [ ] **Step 1:** Write `api.test.ts` with these tests:
  - `addsBearerToken`
  - `throwsApiErrorWithDetail`
  - `clearsTokenAndRedirectsOn401` (mock `fetch` and `location.assign`)
- [ ] **Step 2:** Run `cd Frontend && npx vitest run src/lib/api.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `api.ts`, `auth.ts` and `types.ts`.
- [ ] **Step 4:** Run `npx vitest run && npm run build`. Expected: PASS, and the build succeeds.
- [ ] **Step 5: Commit**
```bash
git add -A Frontend
git commit -m "replaced cra frontend with vite react ts setup"
```

### Task 6: Design tokens from the approved prototype

The author approved the paper prototype on 2026-12-23. The first blue mockup was rejected.

**Files:**
- Create: `Frontend/src/styles/tokens.css`: the prototype's `:root` variables (desk, sheet, sheet2, sheet3, ink, ink2, rule, mark, list colours, shadows), the `[data-theme]` overrides, and base element styles.
- Modify: `Frontend/src/index.css`: `@import "tailwindcss"`, the tokens, and an `@theme` block that maps colours and the font to Tailwind names.
- Create: `Frontend/src/app/theme.ts`: `getTheme(): 'light'|'dark'`, `setTheme(t, origin?: {x:number,y:number})` (uses a view transition with the circular reveal when supported and motion is allowed; stores the choice in `tb.theme`), `initTheme()`.
- Test: `Frontend/src/app/theme.test.ts`

- [ ] **Step 1:** Write `theme.test.ts` with these tests:
  - `initThemeAppliesStoredChoice` (`tb.theme=dark` gives `data-theme="dark"`)
  - `setThemePersistsAndApplies`
  - `worksWithoutViewTransitions`
- [ ] **Step 2:** Run `npx vitest run src/app/theme.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `tokens.css`, `index.css` and `theme.ts`.
- [ ] **Step 4:** Run `npx vitest run && npm run build`. Expected: PASS.
- [ ] **Step 5: Commit**
```bash
git add Frontend docs
git commit -m "added paper design tokens and light dark theme switch"
```

### Task 7: App shell, login and routing

**Files:**
- Create: `Frontend/src/main.tsx` (QueryClient, Router), `src/app/AppShell.tsx` (the floating dock from the prototype: Done pile, quick add and mic; a menu button in the header opens a slide-up nav sheet on phones, and at 900px and above the nav sits in the side column; route transitions with `motion`), `src/app/DockContext.tsx` (exposes the Done pile element and `bumpDone()` so pages can fly rows into it), `src/app/routes.tsx`, `src/features/auth/LoginPage.tsx` (login and first-time register on one screen), `src/features/auth/RequireAuth.tsx`
- Test: `Frontend/src/features/auth/RequireAuth.test.tsx`

**Interfaces:**
- Produces routes: `/login`, `/` (Today), `/lists`, `/lists/:id`, `/settings` (timezone and logout only in this stage).
- Consumes: `api`, `auth` from Task 5; tokens from Task 6.

- [ ] **Step 1:** Write `RequireAuth.test.tsx` with these tests:
  - `redirectsToLoginWithoutToken`
  - `rendersChildrenWithToken`
- [ ] **Step 2:** Run `npx vitest run src/features/auth`. Expected: FAIL.
- [ ] **Step 3:** Implement the shell, login and routes. On first login, set the timezone from `Intl.DateTimeFormat().resolvedOptions().timeZone` with `PATCH /api/me` if it differs.
- [ ] **Step 4:** Run `npx vitest run`. Expected: PASS. Then run the backend and `npm run dev`, register in the browser, and expect to land on `/`.
- [ ] **Step 5: Commit**
```bash
git add Frontend
git commit -m "added app shell login and routing"
```

### Task 8: Today screen

**Files:**
- Create: `Frontend/src/features/today/TodayPage.tsx`, `ProgressRing.tsx`, `TaskRow.tsx` (tap the circle to complete with the signature move: ink fill, then the pen strike drawn with an SVG path, then the row peels and flies to the Done pile, then the list closes the gap, ported from the prototype with WAAPI; swipe left moves the task to tomorrow with `motion` drag; an Undo toast appears), `useCompleteMotion.ts`, `Toast.tsx`, `QuickAdd.tsx` (text bar; Enter creates a task due today in Inbox), `TaskSheet.tsx` (slide-up sheet to edit title, notes, list, date, start time, duration, priority), `useToday.ts`
- Test: `Frontend/src/features/today/useToday.test.tsx`

**Interfaces:**
- Consumes: `GET /api/today`, `POST /api/tasks`, `PATCH /api/tasks/{id}`, `POST /api/tasks/{id}/complete|uncomplete`.
- Produces: `useToday()` returns the TanStack Query result for `TodayDto` (key `['today']`) plus mutations `complete(id)`, `uncomplete(id)`, `create(req)`, `update(id, req)`. All mutations update optimistically and roll back on error.

- [ ] **Step 1:** Write `useToday.test.tsx` with these tests:
  - `completeIsOptimisticAndRollsBackOnError` (mock `api` to reject; the task returns to open)
  - `createAppearsImmediately`
- [ ] **Step 2:** Run `npx vitest run src/features/today`. Expected: FAIL.
- [ ] **Step 3:** Implement the screen to the approved mockup:
  - Overdue shown as the orange tab clipped to the sheet ("N left from yesterday"). Tapping it moves them all to today with the slide-in.
  - Header with the big date that shrinks on scroll, a week strip that folds away, and tomorrow's sheet peeking under today's with its task count.
  - Timed tasks shown as a timeline.
  - Untimed tasks as a list.
  - Progress ring = `doneToday/totalToday`.
  - A short completion animation.
  - An empty state that invites the first capture.
  - The mic button is visible but disabled, with a "coming soon" hint (voice is stage 2).
- [ ] **Step 4:** Run `npx vitest run`. Expected: PASS. Then check in the browser at 375px and 1280px widths: add, complete, swipe, edit in the sheet, and refresh to confirm everything persisted.
- [ ] **Step 5: Commit**
```bash
git add Frontend
git commit -m "added today screen with quick add and swipe to complete"
```

### Task 9: Lists screens

**Files:**
- Create: `Frontend/src/features/lists/ListsPage.tsx` (grid of list cards with colour, icon and open count; create and rename sheet; delete with a confirm that tells you the tasks move to Inbox), `ListDetailPage.tsx` (sections Upcoming, No date, Done (collapsed); reuses `TaskRow` and `TaskSheet`), `useLists.ts`
- Test: `Frontend/src/features/lists/useLists.test.tsx`

**Interfaces:**
- Consumes: `/api/lists` CRUD and `GET /api/tasks?listId=&status=` from Tasks 3 and 4; `TaskRow` and `TaskSheet` from Task 8.
- Produces: `useLists()` (key `['lists']`) and `useListTasks(listId)` (key `['tasks', listId]`). Task mutations also invalidate `['today']` and `['lists']`.

- [ ] **Step 1:** Write `useLists.test.tsx` with these tests:
  - `deletingListInvalidatesListsAndToday`
  - `inboxHasNoDeleteAction` (render `ListsPage` with fixture data; the Inbox card has no delete button)
- [ ] **Step 2:** Run `npx vitest run src/features/lists`. Expected: FAIL.
- [ ] **Step 3:** Implement to the approved look.
- [ ] **Step 4:** Run `npx vitest run`. Expected: PASS. In the browser, create a list, add a task to it from the sheet, delete the list, and confirm the task now shows in Inbox.
- [ ] **Step 5: Commit**
```bash
git add Frontend
git commit -m "added lists page and list details"
```

### Task 10: PWA install and deploy

**Files:**
- Modify: `Frontend/vite.config.ts` (`VitePWA({ registerType: 'autoUpdate', manifest: { name: 'TrackBuddy', short_name: 'TrackBuddy', display: 'standalone', start_url: '/', background_color, theme_color from tokens, icons 192/512 + maskable } })`)
- Create: `Frontend/public/icons/*` (generated from a simple monogram SVG), `Frontend/public/_redirects` or the host's SPA fallback config
- Create: `render.yaml` at the repo root (web service `trackbuddy-api` from `Backend/Dockerfile` with the env var names from Global Constraints, no values; static site `trackbuddy-web` from `Frontend` with `npm ci && npm run build`, publish `dist`, rewrite `/* → /index.html`, env `VITE_API_URL`)
- Modify: `README.md` (rewrite for v2: what it is, how to run locally, env var names, and a link to the archive branch for v1)

- [ ] **Step 1:** Run `npm run build && npx vite preview`, then open it in Chrome. Expected: the DevTools Application panel shows the manifest is valid and the service worker is active, and the "Install app" option appears.
- [ ] **Step 2:** Deploying to Render is outward-facing, so **ask the author first**. With their yes, set the env values in the Render dashboard (the author enters the secrets), deploy, and open the site on an Android phone with "Add to Home Screen". Expected: it opens full-screen on Today.
- [ ] **Step 3: Commit**
```bash
git add Frontend render.yaml README.md
git commit -m "made it installable as pwa and added render deploy config"
```
