# Reference Migration Readiness

The target application now uses the Wi-Fi Coupon Portal reference architecture:

- React and Vite captive portal at `/`
- Protected administrator UI at `/admin`
- Express API with MySQL/MariaDB
- HTTP-only JWT administrator cookies
- Coupon batches and SHA-256 coupon hashes
- Transaction-safe redemption and idempotent session expiration
- Mock and nftables gateway modes

## Local setup

1. Copy `server/.env.example` to `server/.env`.
2. Set database credentials, `JWT_SECRET`, `CLIENT_ORIGIN`, and `PORT`.
3. Run `cd server && npm ci`.
4. Run `npm run migrate`.
5. Run `npm run create-admin`.
6. Run `npm start`.
7. In `client`, run `npm ci` and `npm run dev`.

Keep `GATEWAY_MODE=mock` until the Orange Pi and isolated test network are approved.

## Tests

```powershell
cd server
npm test
```

```powershell
cd client
npm test
npm run test:e2e
npm run build
npm run lint
npm run format:check
```

## Deployment boundary

Live nftables, dnsmasq, Netplan, and systemd activation is not performed automatically. Review and back up the target gateway before running `deploy/setup-gateway.sh` or installing `deploy/pisowifi.service`.

Never commit `.env`, database credentials, JWT secrets, coupon codes, or private gateway credentials.
