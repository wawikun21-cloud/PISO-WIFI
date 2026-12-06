# Wi-Fi Coupon Portal Reference Migration Plan

**Status:** Implementation complete for local/mock and database parity; live gateway/deployment remain hardware-gated.  
**Reference:** `C:\Users\wawik\OneDrive\Desktop\wifi-coupon-portal`  
**Destination:** `C:\Users\wawik\OneDrive\Desktop\vite-app`  
**Base target:** `master`  
**Scope:** Migrate and verify the reference application in this workspace while preserving the target repository's existing, reviewed behavior.

## 1. Approval Gate

Do not begin implementation until the owner approves this plan.

No implementation phase may:
- Copy `.env`, credentials, private keys, database dumps, or node modules.
- Copy or overwrite the reference `.git` directory or worktrees.
- Reset, clean, stash, rebase, merge, or modify the reference repository.
- Change live router, firewall, DNS, network, or Orange Pi configuration.
- Delete, truncate, or mass-update existing database data.
- Replace working behavior without first adding or identifying a regression test.

## 2. Reference Application Baseline

The reference is a JavaScript full-stack Wi-Fi coupon portal with:

- React 19 and Vite for `/` captive portal and `/admin`.
- Node.js, Express 5, and CommonJS server modules.
- MariaDB/MySQL with `mysql2/promise`.
- HTTP-only administrator JWT cookie.
- Bcrypt password verification.
- Coupon batch generation, redemption, status filtering, revocation, update, delete, export, and pagination.
- SHA-256 coupon code hashes rather than plaintext database codes.
- Concurrent redemption protection using MySQL transactions and row locks.
- `wifi_sessions` lifecycle records and a 15-second expiration job.
- Mock and nftables gateway modes.
- ARP/MAC lookup in live gateway mode.
- nftables timeout entries for authorized client MAC addresses.
- Gateway synchronization after process restart.
- Systemd, dnsmasq, nftables, Netplan, and Orange Pi deployment scripts.

The reference repository is ahead by one commit and has seven modified/untracked working-tree items. The migration must inspect and approve the dirty changes individually rather than copying the whole directory.

## 3. Baseline Results

### Reference client

- `npm ci`: dependency restore succeeded.
- `npm test`: 1 test file passed, 8 tests passed.
- `npm run build`: production build passed.

### Reference server

- `npm ci`: dependency restore succeeded.
- `npm test`: not fully usable in the current environment.
- 17 tests passed and 9 failed.
- Observed failures include duplicate test admins, missing/incorrect test database state, and dependent batch/redemption operations receiving failed setup responses.
- These failures require a clean isolated test database and the reference test setup scripts before implementation decisions are based on them.
- `npm audit --omit=dev`: 0 production vulnerabilities.

### Key dirty reference files

The verified commit or working tree contains:

- Batch update and delete routes and controller behavior.
- Additional batch management tests.
- Additional unused-coupon expiry handling in the session service.
- Expanded admin UI and styles.
- `update-admin.sh`, whose source and deployment assumptions must be verified before reuse.

## 4. Architecture Migration Decision

Migrate the reference model into the target rather than merging repositories.

### Preserve

- Existing JavaScript-only source policy.
- React and Vite.
- Feature-oriented UI organization.
- Express 5 and CommonJS or ESM conventions only as an explicitly chosen single module style.
- MySQL/MariaDB as the authoritative database.
- HTTP-only, same-origin administrator cookie authentication.
- Parameterized SQL and transaction-based redemption.
- Coupon code hashing.
- Session expiration and gateway synchronization.
- Responsive, accessible admin and captive-portal UI.

### Replace or adapt

- Target SQLite prototype database: replace with MySQL/MariaDB-compatible schema and repositories.
- Target refresh-token/SQLite auth prototype: replace or clearly separate it from the reference cookie authentication contract.
- Target placeholder backend security records: retain only fields that map to real portal requirements.
- Target NoDogSplash URL assumptions: replace with the reference actual gateway/nftables contract after hardware approval.
- Target mock admin dashboard data: replace with live batch, session, audit, and status APIs.

## 5. Target-to-Reference Mapping

| Reference capability | Target location | Migration action |
|---|---|---|
| Client portal and admin entry | `wifi-coupon-portal/client/src` | Retain React/Vite structure and add a `/` portal plus `/admin` split |
| Express app | `vite-app/server/src/app.js` | Replace prototype route wiring with reference-compatible routes |
| MySQL pool | Reference `server/src/config/database.js` | Create target MySQL pool and startup validation |
| Admin authentication | Reference auth controller/middleware | Adopt HTTP-only cookie JWT and verify admin existence on protected requests |
| Batch generation | Reference coupon controller | Preserve transaction, code-hash, quantity, duration, and deadline behavior |
| Batch management | Reference coupon routes/controller | Add paginated list/detail/coupon endpoints and export |
| Public redemption | Reference redemption controller | Preserve lock-based duplicate prevention and MAC/IP association |
| Session expiration | Reference session service | Preserve UTC and idempotent session/coupon expiry |
| Gateway | Reference gateway/services/deploy | Adapt as a separate hardware-controlled integration |
| Deployment | Reference `deploy/*`, service, scripts | Adapt only after gateway hardware approval |
| Tests | Reference Jest and Vitest suites | Port useful tests and add migration regression coverage |

## 6. Database Plan

### Inspect first

1. Read the live target database schema.
2. Compare existing `admin_users`, `coupon_batches`, `coupons`, `wifi_sessions`, and foreign keys.
3. Identify existing data and indexes.
4. Record a checksum/count snapshot before any migration.

### Migration approach

- Use additive SQL migrations, ordered and reversible.
- Reuse existing IDs and relationships.
- Preserve coupon status values:
  `unused`, `redeemed`, `expired`, `revoked`.
- Preserve session status values:
  `active`, `expired`, `revoked`.
- Keep coupon codes as SHA-256 hashes.
- Add indexes only for verified list/filter/query patterns.
- Use UTC consistently.
- Use transactions for redemption and any multi-table operation.

### Schema baseline

Adapt the reference SQL rather than inventing a second schema:

- `admin_users`
- `coupon_batches`
- `coupons`
- `wifi_sessions`

Any additional table must solve a verified requirement and be approved separately.

Do not copy the target prototype's SQLite `users`, `refresh_tokens`, `plans`, `devices`, `receipts`, or `audit_logs` tables without an explicit mapping decision.

## 7. Backend Migration Plan

### Phase A — Foundation and test isolation

1. Verify and clean an isolated MariaDB/MySQL test database.
2. Fix or replace the reference test setup if it causes cross-test leakage.
3. Define environment validation at server startup.
4. Add a health endpoint that checks database connectivity.
5. Add parameterized MySQL pool configuration.
6. Establish consistent error envelopes and status codes.

### Phase B — Authentication

1. Port the HTTP-only `wifi_admin_token` cookie flow.
2. Preserve `SameSite=Strict`, `HttpOnly`, `Secure` in production, and `/api` path.
3. Validate JWT signature, issuer, expiry, subject, and admin existence.
4. Port login, current-admin, and logout endpoints.
5. Apply same-origin checks to protected state-changing requests.
6. Apply login rate limiting.
7. Remove or isolate the SQLite refresh-token prototype.

Acceptance:
- Valid login succeeds.
- Invalid credentials fail generically.
- Logout clears the cookie.
- Deleted admins lose protected access.
- Protected reads/writes reject unauthenticated callers.

### Phase C — Coupon batches

1. Port batch generation.
2. Preserve quantity, duration, deadline, and batch-name validation.
3. Store only generated code hashes.
4. Return plaintext codes once, at batch-generation response time.
5. Add paginated batch list/detail endpoints.
6. Add paginated and status-filtered coupon-list endpoints.
7. Port batch export, update, delete, and revocation after eligibility rules are verified.
8. Confirm duplicate export/revoke/update behavior against existing tests.

### Phase D — Redemption and sessions

1. Port public redemption.
2. Use a transaction and `FOR UPDATE`/conditional update to prevent double redemption.
3. Reject unknown, redeemed, revoked, and expired coupons.
4. Reject client attempts to override stored duration.
5. Create one session per redeemed coupon.
6. Extend time for repeated active coupons only if approved and tested.
7. Port idempotent session expiration.
8. Mark expired unused coupons according to `redeem_by`.

## 8. Frontend Migration Plan

### Phase E — Captive portal

1. Replace the target customer form with the reference `/` redemption experience.
2. Preserve loading, success, validation, and server-failure states.
3. Show remaining session time with a one-second UI tick and periodic status refresh.
4. Remove browser-side secrets and NoDogSplash placeholders.
5. Do not claim internet access until gateway validation passes.

### Phase F — Administrator UI

1. Preserve existing feature/component conventions.
2. Restore admin state by calling `/api/auth/me` on startup.
3. Add login, protected route handling, logout, and 401 cleanup.
4. Add batch list/detail pages, pagination, status counts, and filters.
5. Add batch generation, export, update/delete, and revocation confirmation.
6. Prevent duplicate submissions.
7. Keep plaintext generated codes visible only in the immediate success state.
8. Ensure protected UI never exposes coupon hashes or database fields.

## 9. Gateway Migration Plan

This phase is gated and must remain disabled until hardware verification.

1. Confirm actual gateway/AP model and firmware.
2. Confirm interface names and LAN/WAN topology.
3. Verify MAC and IP are observable from the gateway.
4. Approve fail-open/fail-closed behavior.
5. Test nftables mode on an isolated SSID or disposable network.
6. Port ARP/MAC lookup, nftables timeout grants, and database synchronization.
7. Verify reconnect behavior and session expiry.
8. Document rollback and restore procedures.
9. Test reboot recovery, backend outage, gateway outage, and expired sessions.

Do not activate `GATEWAY_MODE=nftables` in production as part of an earlier phase.

## 10. Deployment Plan

1. Build and test on a local Windows environment.
2. Back up MySQL before any migration.
3. Apply only approved additive migrations.
4. Provision a least-privilege database user.
5. Deploy environment placeholders, never real secrets.
6. Build the React client and serve it from Express where appropriate.
7. Configure HTTPS in production.
8. Configure CORS from exact frontend origin.
9. Run systemd or PM2 process management.
10. Capture logs and health checks.
11. Verify admin login, batch generation, redemption, expiration, and gateway behavior.
12. Keep database backup and previous application artifact available for rollback.

## 11. Testing and Quality Gates

### Backend

- Authentication success and failure.
- Cookie security options.
- Protected route authorization.
- Batch validation, pagination, list/detail, update/delete, export, and revoke.
- Unknown, redeemed, revoked, expired, concurrent, and malformed coupons.
- Session creation and idempotent expiration.
- Gateway mock behavior and nftables command generation.
- Parameterized SQL and database constraint behavior.

### Frontend

- Captive portal redemption and session status.
- Login/logout and session restoration.
- Protected route behavior.
- Loading, empty, validation, success, and error states.
- Pagination and filtering.
- Revocation confirmation and duplicate-submit prevention.
- Responsive and accessible controls.

### Quality

- ESLint and Prettier pass.
- Production builds pass.
- Dependency audit reviewed.
- Coverage target >80% for meaningful new and migrated behavior.
- Playwright or existing browser test runner only if approved.

## 12. Security Requirements

- Bcrypt password hashes, no plaintext passwords.
- JWT secrets in environment variables only.
- HTTP-only, secure in production, and strict same-site cookies.
- Zod or equivalent runtime validation at API boundaries.
- Parameterized MySQL queries.
- Origin checks on protected state-changing requests.
- Rate limiting for login and redemption.
- No coupon hashes, plaintext codes, JWTs, passwords, or database details in logs.
- Dedicated gateway credentials or secure communication for gateway callbacks.
- Least-privilege database account and restricted CORS.
- No `.env` or credentials committed.

## 13. Execution Phases

1. **Phase 0:** Read-only baseline audit and isolated test environment.
2. **Phase 1:** Database foundation and migration verification.
3. **Phase 2:** Authentication parity.
4. **Phase 3:** Coupon batch management.
5. **Phase 4:** Redemption and session lifecycle.
6. **Phase 5:** Captive-portal and admin frontend.
7. **Phase 6:** Gateway integration on isolated hardware.
8. **Phase 7:** Deployment, production hardening, and rollback.

Each phase ends with focused tests, diff review, and a report. Schema, authentication, state-transition, and live-network work require explicit phase approval.

## 14. Out of Scope

- Live network changes.
- Replacing MySQL with SQLite.
- Redis unless multi-instance rate limiting is deployed.
- RADIUS unless the actual gateway supports it.
- Email notifications.
- QR/PDF features unless added after the reference parity is complete.
- Reference worktree or git history merging.
- Copying `.env`, secrets, generated files, node modules, or build artifacts.

## 15. First Phase Deliverables

Before implementation:

- Final baseline report.
- Live test database plan.
- Database mapping and migration checklist.
- Endpoint/response compatibility matrix.
- Gateway hardware inventory and approval gate.
- Explicit risk and rollback review.
