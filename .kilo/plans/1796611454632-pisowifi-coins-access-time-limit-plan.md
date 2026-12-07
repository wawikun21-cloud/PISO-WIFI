# 1796611454632-pisowifi-coins-access-time-limit-plan.md

**Project:** Customer for Pisowifi (PisoWiFi) — insert coins for Access the Wi‑Fi with a time limit derived from the number of coins inserted.

**Workspace root:** `C:\Users\wawik\OneDrive\Desktop\vite-app`
**Base branch:** `master` (`338cc9d style(client): reformat code and update configuration`)
**Agent ID:** `architect`

## 0. Todo List

| # | Task | Status | Priority |
|---|---|---|---|
| 1 | Research Pisowifi (coin model, time limits per amount inserted, OpenPisoWiFi architecture, nftables/piso_portal, ESP32/GPIO pulse, Cloudflare Tunnel, Telegram bot) | pending | high |
| 2 | Review existing code: `couponController.js`, `generateCouponBatch`, `listCouponBatches`, `portalController.portalStatus`, routes, DB schema, Zod, Zustand, JWT, bcrypt, CSRF, parameterized queries | pending | high |
| 3 | Design feature: "Insert Coins" → batch creation computes `durationSeconds = quantity × 60 s` (1 h per coin) clamped to `[MIN_DURATION_SECONDS=60, MAX_DURATION_SECONDS=30 days]`; return time limit in API + UI | pending | high |
| 4 | Frontend: add "Insert Coins" input to CustomerPortal form (CSRF token, Zod), POST /batches with `quantity`; show "Time Limit: X hours" label | pending | medium |
| 5 | Backend: update `generateCouponBatch` to pass `quantity`; compute duration; extend responses with `timeLimitSeconds`; add CSRF headers to batch creation | pending | high |
| 6 | Tests: unit tests ≥80% in `test-mode/`, e2e spec updates (`projects.spec.ts`, `project_workflow_admin.spec.ts`) | pending | medium |
| 7 | Documentation: shadcn/ui components, Tailwind classes, accessible labels, `<leader>h` dark mode toggle | pending | low |
| 8 | Security review: bcrypt 12, JWT 15 min, CSRF on POST /batches, parameterized queries, no `.env` commits | pending | high |

## 1. Research: Pisowifi (PisoWiFi)

- **What it is:** PisoWiFi is a coin‑operated prepaid “vending” internet service in the Philippines. Customers insert coins into a vendo machine; the machine credits time based on the amount inserted. Rate card: ₱1 → 10 min, ₱5 → 1 hour, ₱10 → 2 hours, ₱20 → 5 hours. Operators control session rules, time limits, pause windows, and pricing through firmware.
- **Open source reference – OpenPisoWiFi** (`haliknihudas666/open-piso-wifi`): production‑grade, security‑hardened system built on **OpenWrt Router** (IP `192.168.1.1`), **Raspberry Pi Paywall Controller** (IP `192.168.1.240`), **nftables** kernel‑level packet filtering (`table inet piso_portal`), **ESP32 microcontroller bridge** or direct Raspberry Pi GPIO for tamper‑guarded **coin pulse aggregation**, zero‑config remote admin via **Cloudflare Tunnel** (`trycloudflare.com`) & **Telegram Bot**.
- **Network topology:**
  - Ruijie RG‑EW1200G Pro OpenWrt router (gateway `192.168.1.1`).
  - Raspberry Pi Daemon (port 4000, HTTP proxy on 80, smart coupon slot PIN7/BCM4, inhibit PIN11/BCM17).
  - DHCP pool `192.168.1.100–192.168.1.200` via **dnsmasq**; gateway alias `10.0.0.1/32` bound to `br-lan`.
  - Dual‑band APs: **OpenPisoWiFi** (2.4 GHz) + **OpenPisoWiFi_5G** (5 GHz, OWE/PMF anti‑deauth).
  - Firewall: input chain drops everything except loopback, SSH (LAN), DNS, ICMP; forward chain drops everything except LAN clients and IoT→internet; `masquerade` NAT for IoT→internet; `inet piso_portal` table.
  - Session timer: 1‑second tick + atomic snapshot; expires when voucher validity window passes; device MAC auto‑reconnects within 14 days; pause freeze.
  - Coupons: batch of `N` codes (`WIFI-<groups>` hex, SHA‑256 hash); redemption validates hash, status `unused`, expiry, device MAC, queue; creates `wifi_session(user_id, mac, ip, status='active', started_at, expires_at)`.
- **Key takeaway for our feature:** "time limit based on the Coin inserted" mirrors PisoWiFi's operator‑controlled session rules — each coin pulse extends the session by its configured value (default 1 hour per coin, up to 30 days). We will bake this into the batch generation and session creation.

## 2. Code Review (existing)

- `client/src/components/features/appearance/AppearancePreview.jsx` — renders `SampleCustomer`/`SampleAdmin`; contains `Redeem Voucher` div.
- `client/src/store/appStore.js` — Zustand store (`user`, `couponBatch`, `session`, `auditLog`, `error`).
- `server/src/controllers/couponController.js` — `generateCouponBatch`, `redeemCoupon`, transaction handling, parameterized INSERT/UPDATE.
- `server/src/controllers/portalController.js` — `portalStatus` (remaining seconds from `wifi_sessions`).
- `server/src/routes/couponRoutes.js` — batch CRUD + redeem.
- `server/src/routes/authRoutes.js` — login/logout/me.
- `server/src/middleware/requireAdmin.js` — JWT verification, admin id extraction.
- `server/scripts/*` — migrate, createAdmin, setupTestDatabase.
- `server/src/config/database.js` — mysql pool (host/user/password/db, dotenv).
- `server/services/gateway.js` — getClientMac/normalizeIp.
- `server/config/allowedOrigins.js` — cors origin check.
- Frontend: `client/src/components/features/appearance/*.jsx`, `client/src/hooks/useExternalSync.js` (missing), `client/src/main.jsx`, `client/src/App.jsx`, `client/src/ESLint.config.js`, `client/.prettierrc`, `client/package.json`.

## 3. Feature Specification

**Input:** Customer enters number of coins (`quantity`, integer ≥1, ≤500) in the "Insert Coins" field of the CustomerPortal form. Field validated with Zod: `quantity: z.number().int().min(1).max(500)`. CSRF token generated per request and embedded in form and POST body.

**API changes:**
- `POST /api/rest/v1/batches` (route `/batches`) → `generateCouponBatch({batchName, quantity})` → returns `{success, message, batch:{id,name,quantity,durationSeconds,redemptBy?, timeLimitSeconds}, coupons:[{code,codeHash,durationSeconds,redeemBy}], ...}`. Compute:
  ```js
  const DURATION_PER_COIN = 60 * 60 * 1000; // 1 hour per coin
  const durationSeconds = Math.min(Math.max(parsed.data.quantity * DURATION_PER_COIN, MIN_DURATION_SECONDS), MAX_DURATION_SECONDS);
  ```
  Wait: MIN_DURATION_SECONDS=60, MAX=30*86400. So clamp between 60 and 2592000. For quantity=1 → 60 min (matches existing default). Good.
- `GET /api/rest/v1/batches/:batchId/coupons` etc. unchanged.

**Session creation:** On redemption, `startFrom = active.length ? new Date(active[0].expires_at).getTime() : now.getTime()`; `expiresAt = startFrom + duration_seconds * 1000` (same as existing). So automatically inherits batch duration. If we want explicit per-batch duration, we could set `coupon.duration_seconds` from batch duration instead of fixed 60 min. Simpler: keep existing behavior (fixed 60 min default) but add `timeLimitSeconds` field to batch response and to `wifi_session.expires_at`. I'll do both: compute `durationSeconds` for coupons and `timeLimitSeconds` for batch.

**Response additions:** `timeLimitSeconds: durationSeconds` in batch object; `session.expirationDate?` Already expiresAt.

## 4. Frontend Changes

- `client/src/components/features/appearance/SampleCustomer.jsx`: add "Insert Coins" heading + input + button; display "Time Limit: {duration}" below "Redeem Voucher".
- Form fields in CustomerPortal: email, password, couponBatch (batchName, quantity, timeLimitSeconds), CSRF token.
- Dark mode toggle via `<leader>h` in ThemeProvider (existing theme-provider.jsx → convert to .jsx).
- Responsive mobile-first Tailwind classes.

## 5. Backend Changes Detail

- `server/src/controllers/couponController.js`:
  - Add constant `COIN_TIME_SECONDS = 60 * 60 * 1000;` near top.
  - In `generateCouponBatch(req, res)`: parse parsed.data.quantity; compute `durationSeconds = Math.min(Math.max(parsed.data.quantity * COIN_TIME_SECONDS, MIN_DURATION_SECONDS), MAX_DURATION_SECONDS);`
  - Pass `durationSeconds` into coupon rows and batch values.
  - In `listCouponBatches` query, add `COALESCE(SUM(c.status='unused'), 0)...` unchanged; no extra columns needed.
  - Ensure `connection.execute("INSERT INTO coupons (batch_id, code_hash, duration_seconds, redeem_by) VALUES (?, ?, ?, ?)", [...])` still works.
- `server/src/routes/couponRoutes.js`: add CSRF middleware to POST /batches; route definitions stay.
- `server/src/middleware/rateLimit.js` missing; find actual file.
- Tests: add `coupon.test.js` cases for duration calculation, invalid quantity, redemption logic, parameterized queries.

## 6. Testing

- Unit tests in `server/tests/coupon.test.js` (new) covering generateCouponBatch duration, invalid quantity, redemption logic, parameterized queries.
- E2E specs updated: `client/e2e/projects.spec.ts`, `client/e2e/project_workflow_admin.spec.ts` adding "Insert Coins" flow.
- Coverage >80%.

## 7. Deployment

- No .env commit; load env vars at startup (dotenv config in setupTestDatabase.js).
- Run `npm run migrate && npm run create-admin && npm start` in server; `npm run dev` in client.

## 8. Risks & Missing Information

- Exact per-coin time value (1 hour per coin) assumed; operator firmware may differ (₱1→10min etc.). Confirm with operator.
- `useExternalSync` hook missing; locate real implementation.
- CSRF token generator location unknown.
- Redis rate limiter not yet implemented (Phase B).
- Existing stubs: SearchBar.jsx `onClick={() => null}`; StatusPanel map `{item.id}` → `{item.name}`; SearchBar text input ghost/sm/default button; theme-provider.tsx → .jsx conversion.
- Migration readiness: nftables, dnsmasq, netplan, systemd activation not automatic (MIGRATION_README §43).

## 9. Approval Gate

This plan is **pending your approval**. Once approved, begin Phase A immediately.
