# 1796611454632-ip-check-enhanced-timer-plan.md

**Project:** Wi-Fi Coupon Portal — CoinInsertion IP Check & Enhanced Timer
**Workspace root:** `C:\Users\wawik\OneDrive\Desktop\vite-app`
**Agent ID:** `architect`

## 0. Todo List

| # | Task | Status | Priority |
|---|---|---|---|
| 1 | Add backend endpoint to check client IP against allowed OrangePi/Pisowifi subnet | pending | high |
| 2 | Update CoinInsertion to fetch and validate client IP on load/poll | pending | high |
| 3 | Add "Wi-Fi Disconnected" button state when IP not in allowed subnet | pending | high |
| 4 | Enhance timer: live 30s countdown with visual progress bar | pending | high |
| 5 | Add warning states at 10s, 5s remaining | pending | medium |
| 6 | Test IP detection and timer enhancements | pending | high |

## 1. Requirements

### IP Address Validation
- **Pisowifi/OrangePi Network**: Based on MIGRATION_README.md, the OrangePi gateway is at `10.0.0.1/32` on `br-lan`, DHCP pool `192.168.1.100–200`
- **Allowed Subnets**: 
  - `10.0.0.0/24` (OrangePi management network)
  - `192.168.1.0/24` (Client DHCP pool)
- **Behavior**: 
  - On page load and each poll, check client IP via backend
  - If IP not in allowed subnets → disable "Insert Coin" button, change text to "Wi-Fi Disconnected"
  - Show message: "Connect to Pisowifi network (10.0.0.x or 192.168.1.x) to insert coins"
  - Re-check on each status poll; auto-re-enable when IP becomes valid

### Enhanced 30s Live Countdown Timer
- **Current**: Button shows "DONE PAYING (XXs)" with text countdown
- **Enhanced**:
  - Visual progress bar/circular indicator around button or below
  - Color changes: Green (>10s) → Yellow (5-10s) → Red (≤5s)
  - Audio/visual warning at 10s and 5s (optional: browser notification)
  - Smooth animation (not jumpy 1s steps)
  - Pause/resume correctly when tab hidden/visible (Page Visibility API)

## 2. Backend Changes

### New Endpoint: `GET /api/coin-slot/check-ip`
```json
// Request: automatic via credentials (IP from req.ip)
// Response:
{
  "success": true,
  "allowed": true,
  "clientIp": "192.168.1.150",
  "allowedSubnets": ["10.0.0.0/24", "192.168.1.0/24"],
  "message": "Connected to Pisowifi network"
}
// If not allowed:
{
  "success": true,
  "allowed": false,
  "clientIp": "192.168.50.5",
  "allowedSubnets": ["10.0.0.0/24", "192.168.1.0/24"],
  "message": "Not connected to Pisowifi network. Connect to Wi-Fi (10.0.0.x or 192.168.1.x)"
}
```

### Configuration
- Store allowed subnets in environment variable or config file
- Default: `["10.0.0.0/24", "192.168.1.0/24"]`

### Updated Status Response
Add `ipAllowed` field to `GET /api/coin-slot/status`:
```json
{
  "ipAllowed": true,
  "clientIp": "192.168.1.150"
}
```

## 3. Frontend Changes

### CoinInsertion Component Updates

**New State:**
```javascript
const [ipCheck, setIpCheck] = useState({
  allowed: true,
  clientIp: null,
  message: "",
  checking: true,
})
```

**IP Check Flow:**
1. On mount: call `checkIp()` before allowing session start
2. On each status poll: also check IP (or separate slower poll, e.g., every 5s)
3. If `!ipCheck.allowed`:
   - Button disabled, text = "Wi-Fi Disconnected"
   - Show warning banner with `ipCheck.message`
   - "Insert Coin" button hidden/replaced
4. If `ipCheck.allowed` becomes true:
   - Restore normal button
   - Clear warning

**Enhanced Timer UI:**
```
┌─────────────────────────────────────┐
│  DONE PAYING (25s)                  │
│  ████████████████░░░░░░░░░░░░░░  83% │
└─────────────────────────────────────┘
  Green bar (>10s) → Yellow (5-10s) → Red (≤5s)
```

**Implementation:**
- Use `requestAnimationFrame` for smooth progress bar
- Or CSS animation with `--progress` custom property
- Countdown updates every 100ms for smoothness
- Page Visibility API: pause countdown when tab hidden, resume on visible

**Button States Priority:**
1. `ipCheck.checking` → "Checking connection..." (disabled)
2. `!ipCheck.allowed` → "Wi-Fi Disconnected" (disabled, warning banner)
3. `phase === "locked"` → "Waiting... (XXs)" (disabled)
4. `phase === "waiting"` → "DONE PAYING (XXs)" with progress bar
5. `phase === "inserting"` → "DONE PAYING (XXs)" with progress bar
6. `phase === "finalizing"` → "Finalizing..." (disabled)
7. `phase === "idle"` → "Insert Coin"

## 4. Implementation Plan

### Phase A — Backend
1. Add `ALLOWED_SUBNETS` config (env var with defaults)
2. Create `checkIpMiddleware` or helper function
3. Add `GET /api/coin-slot/check-ip` endpoint
4. Update `getCoinSlotStatus` to include `ipAllowed`, `clientIp`
5. Apply `coinSlotRateLimiter` to new endpoint

### Phase B — Frontend
1. Add `checkIp` to `coinSlotApi`
2. Add IP check state and effect in `CoinInsertion`
3. Call `checkIp` on mount and periodically
4. Add conditional rendering for "Wi-Fi Disconnected" state
5. Enhance timer with progress bar component
5. Add CSS for progress bar with color transitions
6. Integrate Page Visibility API for timer pause/resume

### Phase C — Testing
1. Test with IP in allowed subnet → normal flow
2. Test with IP outside subnet → "Wi-Fi Disconnected"
3. Test IP change during session (simulate network switch)
5. Test timer smoothness and color transitions
6. Test tab hide/show pauses timer correctly

## 5. Acceptance Criteria

- [ ] Page loads, checks IP immediately
- [ ] If on Pisowifi (10.0.0.x or 192.168.1.x) → normal "Insert Coin" button
- [ ] If on other network → "Wi-Fi Disconnected" button, warning banner
- [ ] IP re-checked every status poll (1s) or dedicated poll (5s)
- [ ] Network switch detected → UI updates automatically
- [ ] Timer: smooth progress bar (not jumpy)
- [ ] Timer colors: Green → Yellow (10s) → Red (5s)
- [ ] Tab hidden → timer pauses; tab visible → resumes
- [ ] Countdown text matches progress bar
- [ ] No layout shift during state transitions

## 6. Risks

| Risk | Mitigation |
|---|---|
| `req.ip` behind proxy | Trust proxy headers, use `x-forwarded-for` |
| IPv6 addresses | Handle IPv6-mapped IPv4, or restrict to IPv4 |
| Mobile network switching | Debounce IP changes, show "Reconnecting..." |
| Timer drift | Server-authoritative `lockExpiresAt`, client interpolates |

---

*Plan pending approval. Once approved, begin Phase A (Backend).*