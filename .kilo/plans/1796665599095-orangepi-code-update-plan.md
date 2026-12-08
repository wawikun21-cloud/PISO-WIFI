# 1796665599095-orangepi-code-update-plan.md

## Objective
Migrate the old **Orange Pi** reference implementation into this `vite-app` repo (client + server). Current Orange Pi runs the legacy code that was used as a development reference; this repo uses React + Vite frontend, Express API, MySQL/MariaDB, JWT middleware, bcrypt passwords, Zod validation, CSRF protection, etc.

## Stages & Tasks

1. **Audit & baseline**
   - Diff new files vs old Orange Pi: `client/src/components/features/customer/CoinInsertion.jsx`, `CustomerPortalPage.jsx`, `lib/api.js`, `app.js`, controllers (`coinSlotController`, `couponController`, `coinDenominationController`), routes, SQL migrations (`sql/*.sql`), middleware (`rateLimit`, `requireAdmin`), config/database.js.
   - Identify what changed from the reference (e.g., lock logic, coin slot polling, coupon batch generation).

2. **Frontend migration** (Frontend Engineer)
   - Rewrite `CoinInsertion.jsx` per shadcn/ui conventions: `<Button>` component, Tailwind CSS classes, accessible labels, `aria-expanded`, dark mode toggle via `<leader>h`.
   - Mobile-first responsive layout, responsive grid, form CSRF token protection on submit/AJAX.
   - Hooks at top level only, `use` naming, Zustand global state, never mutate state directly, camelCase props/state variables.

3. **Backend migration** (Backend Engineer)
   - Move `server/src/app.js`, controllers, routes (`coinDenominationRoutes`, `coinSlotRoutes`, `appearanceRoutes`, `authRoutes`, `couponRoutes`), middleware (`rateLimit`, `requireAdmin`, `captivePortal`).
   - Implement parameterized SQL queries (placeholders, never concatenate strings).
   - Add Zod schemas: `legacyBatchSchema`, `coinBreakdownSchema`, `generateBatchSchema` (union of formats).
   - Expose `/api/*` endpoints as defined in PROJECT_GOVERNANCE §9.

4. **Database setup & migrations** (Backend Engineer)
   - Run `npm run migrate` via `migrationService.runMigrations()` to create tables:
     - `coupon_batches`, `coupons`, `wifi_sessions`, `schema_migrations`.
   - Verify DB name via `SELECT DATABASE()`.
   - Ensure `DB_NAME` env var is set before starting the server.

5. **Environment / secrets** (Client)
   - Copy `server/.env.example` → `server/.env`; set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET` (≥32 chars), `CLIENT_ORIGIN`, `PORT`.
   - Load env vars at startup (`dotenv.config({path: ...})`). Never commit `.env`; never store passwords in plain text — hash with bcrypt 12 salt rounds.

6. **Security hardening** (All agents)
   - bcrypt with 12 salt rounds for all password hashing.
   - Short-lived JWT (15 min) + refresh tokens for long sessions (jwt_middleware rules).
   - CSRF tokens on forms and AJAX calls (csrf_protection rule).
   - Parameterized queries everywhere (sql_queries rule).
   - Sanitize HTML output; restrict files; mobile-first styling.

7. **Testing** (>80% coverage)
   - Write tests for every feature; test-mode directory `test-mode/`.
   - E2E specs: `e2e/projects.spec.ts`, `e2e/project_workflow_admin.spec.ts`.
   - Run `npm test` and `npm run format:check`.

8. **Lint / formatting**
   - eslint (react-hooks-of-hooks, security, prettier), prettier --check, `npm run lint`, `npm run format`.

9. **Deploy to Orange Pi** (deployment question needed)
   - On Orange Pi: `cd server && npm ci && npm run migrate && npm run create-admin && npm start`.
   - Then run `sudo ./deploy/setup-gateway.sh <WAN_IF> <LAN_IF>` (requires WAN/LAN interfaces).
   - Install `mariadb-server`, `dnsmasq`, `nftables` (`apt-get update && apt-get install -y ...`).
   - Apply netplan `90-pisowifi.yaml`; enable/start `pisowifi-firewall.service`; keep `GATEWAY_MODE=mock` until approved.

## Git on Orange Pi
- Yes, you can `git pull` from local changes outside Orange Pi. Steps:
  1. Make sure you're on the base branch (`main` or `master-2`).
  2. `git fetch origin` (or `git pull origin main` if already synced).
  3. If uncommitted local changes exist, either commit them first or stash/push them locally, then `git pull origin main` will bring in latest.
  4. To always pull from *your* local work without pushing, add a bare clone as upstream: `git remote add upstream <bare-url>` and `git pull upstream main`. This works even when the source isn't pushed yet.
- Be careful not to lose local changes: after pulling, resolve any conflicts manually.

## Questions for Deployment to Orange Pi
1. What is the exact target setup on the Orange Pi — OS version, hardware (Raspberry Pi model), network interfaces (WAN/LAN), whether Docker is used, and where the MySQL/MariaDB instance is hosted?
2. Should we keep `GATEWAY_MODE=mock` until the isolated test network is approved?

## Next Steps
- Review audit findings; assign Frontend Engineer to rewrite UI components, Backend Engineer to implement controllers/routes/SQL, Code Reviewer for each change.
- Once confirmed, open PRs and run full test suite.
