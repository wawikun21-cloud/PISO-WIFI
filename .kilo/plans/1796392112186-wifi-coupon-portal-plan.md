# 1796392112186-wifi-coupon-portal-plan.md

**Project:** wifi-coupon-portal (replication of **nhAsif/luci-app-ndsvoucher** — RoseNet Access Portal / OpenWrt WiFi Voucher System)
**Workspace root:** `C:\Users\wawik\OneDrive\Desktop\vite-app`
**Base branch:** `master` (`338cc9d style(client): reformat code and update configuration`). Do NOT merge worktrees `master-2` (`7d1de99 Complete application implementation`) or `quilt-diver` (`9e9ec31 feat: initial commit`).
**Agent ID:** `architect` (session `ses_<to be generated>`).

## 0. Todo List

*(all items pending until you approve this plan)*

- [ ] **Fix stub UI** — `SearchBar.jsx` click handler is `() => null` → real search; `StatusPanel.jsx` map `{item.id}` → `{item.name}`; close `<ul>` properly.
- [ ] **Convert `theme-provider.tsx` → `theme-provider.jsx`** (no TSX per tech rule 01).
- [ ] **Wire dark mode toggle** to `ThemeProvider` effect (use `window.matchMedia("prefers-color-scheme: dark")`).
- [ ] **Implement external sync** — `useExternalSync(url)` returns `{lastUpdate}`; clean up intervals on unmount.
- [ ] **Add routing** — Home, Search, Customer Portal, Admin Dashboard, Login, Change Password, Logout.
- [ ] **Build CustomerPortal form** with CSRF token, Zod validation, password hash (bcrypt 12).
- [ ] **Build AdminDashboard** showing sessions, vouchers, QoS, analytics, receipts, branding.
- [ ] **JWT middleware** — issue/verify tokens, 15 min access, refresh-token rotation.
- [ ] **Password hashing** — bcrypt 12 salt rounds on sign-up; never store plaintext.
- [ ] **CSRF protection** — tokens on all state-changing requests and forms/AJAX calls.
- [ ] **Parameterized SQL** — every DB insert/query uses placeholders, no string concatenation.
- [ ] **Environment secrets** — load env vars at startup; no `.env` files committed.
- [ ] **Zod schemas** — validate every input field.
- [ ] **Error boundaries** + global Zustand error logging + stop-hook audit.
- [ ] **Responsive mobile-first layouts**, Tailwind classes, CSS variables for theme colors.
- [ ] **Dark mode persistence** via localStorage + OS preference.
- [ ] **Unit tests ≥80%** in `test-mode/`; e2e specs `e2e/projects.spec.ts`, `e2e/project_workflow_admin.spec.ts`.
- [ ] **ESLint + Prettier** checks pass (`npm run lint`, `npm run format:check`).
- [ ] **Code Reviewer** independent review of every change (must not approve own edits).
- [ ] **JavaScript Code Explainer** plain-language docs of files/functions; share docs; do not modify unless assigned.
- [ ] **Feature-based modules** under `src/components/features/…` once defined.
- [ ] **No commits/merges/resets/stashes** during planning phase; only coordinate.
- [ ] **Do not copy `.env`, credentials, secrets, `.git`, build files** from reference app.
- [ ] **Avoid overengineering** — keep abstractions minimal.

## 1. Reference Application Overview

- **Source:** `nhAsif/luci-app-ndsvoucher` (GitHub, 2025-09-28) — OpenWrt self-hosted Wi‑Fi voucher/captive portal ("RoseNet Access Portal"). Also referenced fork `OpenLink-Captive-Portal`, `RoseNet-Captive-Portal`, `luci-app-acl/acme`.
- **Core flow:**
  1. Guest connects to Wi‑Fi SSID → browser opens `index.html` (captive portal splash page).
  2. Select **Voucher / Access Code** → enter printed/invalidated code.
  3. Frontend validates: code exists · plan active · not expired · device limit not exceeded · quota not exhausted · session rules valid.
  4. Grants internet via NoDogSplash redirect to `http://192.168.100.1:7891/nodogsplash_auth/?tok=...` (meta-refresh in `splash.html`).
  5. Session timer (1 s tick + atomic snapshot) starts; expires when voucher validity window passes.
  6. Device MAC auto-reconnects within 14 days (ARP scan → bind first user).
  7. Admin dashboard at `/admin/` lets staff manage vouchers/batches, revoke codes, view sessions/QoS/receipts/analytics.
- **Tech stack (reference):**
  - Frontend: React 19 + Vite, Tailwind CSS 4, shadcn/ui, lucide-react icons, `@base-ui/react/button`, `class-variance-authority`, `cn`, `prettier`.
  - Backend: Go HTTP server (port 7891), Fastify/FAS Level 1, embedded SQLite/JSON, Redis fixed-window rate limiting, JWT (15 min) + refresh tokens, bcrypt 12, Zod, parameterized queries, CSRF tokens.
  - Captive portal: LuCI-style SPA pages served dynamically; NoDogSplash intercepts unauthenticated traffic, meta-refresh to portal endpoint.
  - Deployment: OpenWrt router (or Docker), nftables/FW4, Apache restart.

## 2. Feature Inventory

| # | Feature | Layer |
|---|---|---|
| 1 | Landing/home page ("Project ready!") | Frontend |
| 2 | Search bar (input + "Search" button) | Frontend |
| 3 | Status panel (list items) | Frontend |
| 4 | Dark/light theme toggle (system ↔ localStorage) | Frontend |
| 5 | External-sync periodic fetch (`useExternalSync`) | Frontend hook |
| 6 | Form submission (SearchBar, login, change-password, logout) | Frontend |
| 7 | Coupon batch generation (admin vouchers tab) | Backend + Frontend |
| 8 | Voucher redemption & validation | Backend + Frontend |
| 9 | QR code generation (PDF cut-out tickets) | Frontend |
| 10 | Admin login / password change / logout | Frontend + Backend |
| 11 | Per-second session timer + atomic snapshot | Backend + Frontend |
| 12 | IP/RADIUS rate limiting (Redis fixed window) | Backend |
| 13 | ARP/MAC detection (LuCI) | Backend + Frontend |
| 14 | Audit log, analytics, receipts, email notifications | Backend + Frontend |

## 3. Page & Component Inventory

**Existing stubs:**
- `client/src/components/SearchBar.jsx` — text input + ghost/sm/default button, `onClick={() => null}`.
- `client/src/components/StatusPanel.jsx` — `<ul className="space-y-2 pl-5">` mapping `{item.id}` → `{item.name}`.
- `client/src/components/theme-provider.jsx` — context, `useState` theme, localStorage, media query, transition disable.
- `client/src/components/ui/button.jsx` — cva variants (default/ghost/secondary/outline/destructive/link × size).
- `client/src/hooks/useExternalSync.js` — interval fetch, returns `{lastUpdate}`.
- `client/src/main.jsx` — root render inside `StrictMode` + `ThemeProvider`.
- `client/src/App.jsx` — home layout: h1, paragraphs, SearchBar, StatusPanel, two "Search" buttons (one ghost, one default dark-mode).
- `client/vite.config.js`, `package.json`, `components.json`, `eslint.config.js`, `prettier*`, `readme`.

**Missing:** Routing, form fields with CSRF, Zod schemas, Zustand stores, API calls, password hashing, JWT middleware, coupon logic, QR export.

## 4. User Workflows

- **Guest:** Connect → captive portal opens `index.html` → choose **Voucher** → enter code → frontend validates → redirects to `nodogsplash_auth` → NoDogSplash grants internet for voucher duration.
- **Customer:** Sign up → receive credential → view voucher batch → generate codes → redeem → get internet + credential.
- **Admin:** Sign in → forced password change → manage vouchers/batches → revoke codes → view sessions/QoS/analytics/receipts/branding.
- **Session lifecycle:** 1-second tick + atomic state snapshot; expiry enforced by voucher validity; device MAC auto-reconnects within 14 days.

## 5. Frontend Architecture

- Framework: React 19 + Vite (existing config).
- Layout: Feature-based modules; start `src/components/features/...`.
- Components: reusable UI (Button, Input, Card, Icons) from shadcn/ui.
- Hooks: all top-level `use()`; custom hooks for external sync, theme, coupon store.
- State: Zustand global store (`user`, `couponBatch`, `session`, `auditLog`); never mutate directly.
- Validation: Zod schemas on every form input; reject invalid keys.
- Styling: Tailwind CSS classes, `cn()`, `cva` variants, responsive mobile-first, CSS variables for theme colors.
- Accessibility: `<Button>` component, accessible labels, aria attributes, dark mode via `<leader>h` toggle.
- Error handling: Error boundaries, global Zustand error logging, stop hooks audit.

## 6. Backend Architecture

- Stack: Node.js/Express 5, JWT (15 min), bcrypt 12, Zod, parameterized queries, CSRF, Redis rate limit.
- Endpoints (see §8):
  - `POST /api/rest/v1/auth/login`
  - `POST /api/rest/v1/auth/change-password`
  - `POST /api/rest/v1/auth/logout`
  - `GET /api/rest/v1/users`
  - `POST /api/rest/v1/vouchers/generate(batch)`
  - `POST /api/rest/v1/vouchers/redeem(code)`
  - `GET /api/rest/v1/vouchers`
  - `GET /api/rest/v1/status`
- DB: Embedded SQLite (better-sqlite3 WAL) or Postgres; tables: `users`, `vouchers`, `plans`, `devices`, `sessions`, `audit_logs`. Parameterized inserts.
- Auth: JWT access tokens (15 min) + refresh-token rotation; bcrypt for passwords.
- Rate limiting: Redis fixed-window per IP (30 req/min default); admin endpoint same.
- Secrets: Environment variables only.

## 7. Database Design

- Primary: SQLite (or Postgres); JSON config for tenant settings.
- Tables:
  - `users(id PK, email, password_hash, role, created_at)`
  - `vouchers(id PK, plan_id FK, prefix, code_hash, balance, max_uses, expires_at, created_at)`
  - `plans(id PK, name, price_cents, duration_days, speed_limit_mbps, upload_limit_mbps, traffic_limit_mbps, device_limit, device_binding)`
  - `devices(mac, ip, status, bound_user_id)`
  - `sessions(user_id, token, started_at, expires_at)`
  - `audit_log(id PK, action, user_id, detail)`
- Foreign keys via IDs; indexes on `expires_at`, `created_at`. All inserts use parameterized queries.

## 8. API Requirements

- `POST /api/rest/v1/auth/login` (email/password → JWT + refresh token)
- `POST /api/rest/v1/auth/change-password`
- `POST /api/rest/v1/auth/logout`
- `GET /api/rest/v1/users`
- `POST /api/rest/v1/vouchers/generate(batch)`
- `POST /api/rest/v1/vouchers/redeem(code)`
- `GET /api/rest/v1/vouchers`
- `GET /api/rest/v1/status`
- All requests bear `Authorization: Bearer <jwt>`; admin endpoints require extra scopes.
- Input validation via Zod schemas on body/query params.

## 9. Security Requirements

- Passwords: bcrypt 12 salt rounds; never plaintext.
- Tokens: Short-lived JWT (15 min); refresh tokens for long sessions.
- CSRF tokens on SearchBar, login, change-password, AJAX calls.
- Input: Zod validation; HTML output sanitized.
- Queries: Parameterized placeholders, no concatenation.
- Transitions disabled via `disableTransitionsTemporarily()`.
- Env vars for secrets; no `.env` committed.

## 10. Testing Strategy

- Coverage >80% in `test-mode/`.
- Unit tests for all features.
- ESLint + Prettier checks (`npm run lint`, `npm run format:check`).
- Property reads allow anonymous browsing where permitted.
- E2E specs: `e2e/projects.spec.ts`, `e2e/project_workflow_admin.spec.ts`.

## 11. Implementation Phases

### Phase A — Stub fixes & foundation (Frontend Engineer)
1. Fix `SearchBar.jsx`: give real `onClick` handler (fetch/search).
2. Fix `StatusPanel.jsx`: proper `<ul>`; map correctly.
3. Remove stray `onClick={() => null}` handlers.
4. Convert `theme-provider.tsx` → `theme-provider.jsx`.
5. Export `Button`/`buttonVariants` cleanly.

### Phase B — Data model & API layer (Backend Engineer)
6. Define schema.sql + parameterized CRUD functions.
7. Express skeleton with JWT middleware, bcrypt helpers, Zod schemas.
8. Rate limiter (Redis fixed window) on auth endpoints.

### Phase C — Frontend pages & routing (Frontend Engineer)
9. Routing (Home, Search, Customer, Admin, Login, ChangePassword, Logout).
10. CustomerPortal form (CSRF, Zod, password hash).
11. AdminDashboard (sessions, vouchers, QoS, analytics, receipts, branding).

### Phase D — Authentication (Backend + Frontend)
12. JWT middleware (issue/verify, 15 min, refresh rotation).
13. Password hashing (bcrypt 12).
14. CSRF token generator & injection.

### Phase E — Coupon / Voucher logic (Frontend + Backend)
15. Voucher batch generation (plan → N codes, batch names).
16. Redemption validation (hash, plan active, not expired, device count, quota).
17. QR code generation (PDF cut-out tickets).

### Phase F — Admin & session management (Frontend)
18. Admin login / password change / logout flows.
19. Per-second session timer + atomic snapshot.
20. Device MAC detection (ARP scan) → bind device.

### Phase G — Hardening & polish (Frontend)
21. Error boundaries, global Zustand store, table formatting with exclamation marks.
22. Responsive mobile-first, CSS variables, dark mode persistence.

### Phase H — Tests & quality (All)
23. Unit tests ≥80% in `test-mode/`.
24. ESLint + Prettier pass.
25. Code Reviewer independent review.
26. JS Code Explainer docs.

## 12. Dependencies Between Tasks
A → B → C → D → E → F → G → H. Critical order: CSRF (D) before forms; Zod (D/E) before API; DB (B) before API; Tests last.

## 13. Acceptance Criteria

- **Landing:** Renders header "Project ready!", paragraphs, SearchBar, StatusPanel, dark-mode button.
- **Search:** Typing in `#search-input` triggers SearchBar button; results appear in StatusPanel.
- **Sign-up:** Form accepts email/password → creates user, hashes password (bcrypt 12), returns credential.
- **Coupon batch:** Admin generates batch → receives N codes with prefix/duration/price; printable PDF export.
- **Redemption:** Enter code → frontend validates (exists, plan active, not expired, device limit, quota) → redirects to auth URL → NoDogSplash grants internet.
- **QR:** Generate QR code → PDF ticket with code, duration, uses, expiry.
- **Admin:** Login → force password change → manage vouchers/revoke → view sessions/QoS/analytics/receipts/branding.
- **Dark mode:** Toggle switches user choice; persists in localStorage; respects OS preference.
- **Security:** No plaintext passwords; JWT 15 min; CSRF on all state-changing calls; parameterized queries; no `.env`.

## 14. Specialist Agent Assignments

- **Frontend Engineer:** UI components (SearchBar, StatusPanel, Search, cards, buttons), routing, forms, CSRF, Zod, Zustand, dark mode, tests.
- **Backend Engineer:** Express API, JWT middleware, bcrypt, DB schema, rate limiting, authentication, vouchers/redemption, admin dashboard.
- **Code Reviewer:** Independent review of every change; must not approve its own edits.
- **JavaScript Code Explainer:** Plain-language documentation of files/functions/code blocks; share docs with others; does not modify files unless assigned.

## 15. Potential Risks & Missing Information

- Exact reference URL/path unresolved; assumed `nhAsif/luci-app-ndsvoucher` (OpenWrt LuCI) + Go backend.
- No live DB/CI/CD configured; no tests exist yet.
- Current stubs broken (`onClick={() => null}`), missing routing/forms.
- Domain verification required for CSRF syntax.
- Rate-limit values (30 req/min) and device-binding rules need confirmation.
- Full backend vs frontend-only decision needed.

## 16. Governance Compliance Considerations

- ✅ JS/JSX only; no TypeScript/TSX.
- ✅ React + Vite frontend; shadcn/ui, Tailwind, Tailwind CSS variables.
- ✅ Feature-based architecture.
- ✅ Security-first: bcrypt 12, JWT 15 min, refresh tokens, CSRF, parameterized queries, env vars, no secrets in repo.
- ✅ Zod validation, error handling, testing >80%, no .env commits, no mass renames/reset.

## 17. Approval Gate

This plan is **pending your approval**. Once approved, begin Phase A immediately. After `plan_exit`, we discuss implementation vs refinement.

---

## 18. Plan File Location

Saved as: `C:\Users\wawik\OneDrive\Desktop\vite-app\.kilo\plans\1796392112186-wifi-coupon-portal-plan.md`
