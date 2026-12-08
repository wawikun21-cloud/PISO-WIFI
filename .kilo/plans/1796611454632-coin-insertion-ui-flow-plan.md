# 1796611454632-coin-insertion-ui-flow-plan.md

**Project:** Wi-Fi Coupon Portal — CoinInsertion Component UI Flow Update
**Workspace root:** `C:\Users\wawik\OneDrive\Desktop\vite-app`
**Agent ID:** `architect`

## 0. Todo List

| # | Task | Status | Priority |
|---|---|---|---|
| 1 | Add `accepting` state + session lock + 30s timeout to backend coin slot controller | pending | high |
| 2 | Update `/start` endpoint: enable acceptor, acquire lock, start 30s timer | pending | high |
| 3 | Update `/insert` endpoint: check `accepting` + lock ownership, reset 30s timer | pending | high |
| 4 | Update `/finalize` endpoint: release lock, disable acceptor | pending | high |
| 5 | Add `/cancel` endpoint: release lock, disable acceptor | pending | high |
| 6 | Add background timeout monitor (clears expired sessions) | pending | high |
| 7 | Update CoinInsertion: button toggles "Insert Coin" ↔ "DONE PAYING" | pending | high |
| 8 | Add 30s countdown timer UI with visual warning | pending | high |
| 9 | Handle multi-user: disable button for other users when locked | pending | high |
| 10 | Show time duration in HH:MM:SS format after finalizing | pending | high |
| 11 | Hide "Session Status" by default, add toggle info icon | pending | medium |
| 12 | Test complete flow including multi-user and timeout scenarios | pending | high |

## 1. Current Behavior

- CoinInsertion auto-starts session on mount
- Polls status every second
- Hardware coin acceptor always active
- Button shows "Get Wi-Fi Access" after coins detected
- Session Status always visible

## 2. Desired Behavior

### User Flow (Single User)
1. **Initial State**: Button shows "Insert Coin", coin acceptor **disabled**, no active session
2. **User clicks "Insert Coin"**: 
   - Calls backend to acquire session lock + enable coin acceptor (`accepting: true`)
   - Starts **30-second countdown timer**
   - Button changes to "DONE PAYING" with countdown (e.g., "DONE PAYING (25s)")
   - Coin acceptor now accepts coins
3. **User inserts coins**:
   - UI shows real-time pulse count and breakdown
   - **Each coin resets 30-second timer**
   - Countdown restarts from 30s
4. **User clicks "DONE PAYING"**:
   - Calls backend to release lock + disable coin acceptor (`accepting: false`)
   - Finalizes session → creates coupon batch
   - Shows time duration in **HH:MM:SS** format (e.g., "01:20:00")
5. **Session Status**: Hidden by default, toggleable via info icon (ℹ️)

### Multi-User Protection
- **First user** who clicks "Insert Coin" acquires the session lock
- **Other users** see button **disabled** with message: "Another user is inserting coins"
- When lock released (finalize/cancel/timeout), other users' buttons re-enable
- Only lock owner can insert coins or finalize

### 30-Second Timeout with Reset
- Timer starts when lock acquired (user clicks "Insert Coin")
- If **no coin inserted within 30s** → session auto-cancels:
  - Lock released
  - Acceptor disabled
  - All users' buttons re-enable
- **Each coin insert resets timer to 30s**
- Visual countdown in button: "DONE PAYING (25s)" → "DONE PAYING (30s)" on coin insert

## 3. Implementation Plan

### Phase A — Backend (Coin Slot Controller)

**New State Fields:**
```javascript
coinSlotState = {
  isActive: false,           // session exists
  accepting: false,          // acceptor enabled
  pulseCount: 0,
  coinBreakdown: { 1:0, 5:0, 10:0, 20:0 },
  sessionId: null,
  lockedBy: null,            // client identifier (IP + user agent hash)
  lockExpiresAt: null,       // timestamp when lock expires
  timeoutTimer: null,        // setTimeout reference
}
```

**Endpoints:**

| Endpoint | Behavior |
|---|---|
| `POST /start` | Acquire lock if free. Set `accepting=true`, `lockedBy=clientId`, `lockExpiresAt=now+30s`. Start timeout timer. Return `lockAcquired: true`. If locked by another → `lockAcquired: false`, return `lockedBy`, `expiresIn`. |
| `POST /insert` | Verify `accepting=true` AND `lockedBy=clientId`. Increment pulses. **Reset `lockExpiresAt=now+30s`**. Restart timeout timer. |
| `POST /finalize` | Verify `lockedBy=clientId`. Create batch. Release lock (`lockedBy=null`, `accepting=false`, clear timer). |
| `POST /cancel` | Verify `lockedBy=clientId`. Release lock. |
| `GET /status` | Include `lockedBy`, `lockExpiresAt`, `timeRemaining`, `isLockedByCurrentClient`. |

**Background Timeout Monitor:**
- Runs every 5 seconds
- Finds sessions where `lockExpiresAt < now` AND `accepting=true`
- Auto-cancels: releases lock, disables acceptor, clears timer

### Phase B — Frontend (CoinInsertion Component)

**New State:**
```javascript
const [lockStatus, setLockStatus] = useState({
  locked: false,
  lockedByMe: false,
  lockedBy: null,
  timeRemaining: 0,
  expiresAt: null,
})
```

**Button Logic:**
| State | Button Text | Enabled | Action |
|---|---|---|---|
| No lock | "Insert Coin" | ✅ | `startSession()` |
| Locked by me, accepting | "DONE PAYING (25s)" | ✅ | `finalizeSession()` |
| Locked by me, timeout | "Insert Coin" | ✅ | `startSession()` (re-acquire) |
| Locked by other | "Waiting... (15s)" | ❌ | — |

**Countdown Timer:**
- Updates every second from `lockExpiresAt`
- Visual: button text shows remaining seconds
- Warning at ≤5s: button turns yellow/red

**Polling:**
- Continue polling `/status` every second
- Update `lockStatus` from response
- Auto-re-enable button when lock released by other user

**Session Status:**
- Hidden by default
- Info icon (ℹ️) toggles visibility
- Shows pulse count, breakdown, total duration

### Phase C — Testing

1. **Single user**: Insert Coin → 30s countdown → insert coin → timer resets → DONE PAYING → HH:MM:SS
2. **Timeout**: Insert Coin → wait 30s → auto-cancel → button re-enables
3. **Multi-user**: User A clicks Insert Coin → User B sees disabled button → User A finalizes → User B button re-enables
4. **Concurrent clicks**: Two users click simultaneously → only one gets lock
5. **Page unload**: Cleanup on unload (call cancel if locked by me)

## 4. API Contract Updates

### GET /api/coin-slot/status
```json
{
  "success": true,
  "isActive": true,
  "accepting": true,
  "pulseCount": 15,
  "coinBreakdown": { "1": 5, "5": 2, "10": 0, "20": 0 },
  "totalDuration": 10200,
  "formattedDuration": "02:50:00",
  "sessionId": "session_1701900000000",
  "lockedBy": "a1b2c3d4",
  "lockExpiresAt": "2024-12-07T10:30:45.000Z",
  "timeRemaining": 25,
  "isLockedByCurrentClient": true
}
```

### POST /api/coin-slot/start
```json
// Success (lock acquired)
{ "success": true, "lockAcquired": true, "sessionId": "...", "timeRemaining": 30 }

// Failure (locked by another)
{ "success": false, "lockAcquired": false, "message": "Another user is inserting coins", "lockedBy": "x9y8z7w6", "timeRemaining": 18 }
```

### POST /api/coin-slot/insert
```json
{ "success": true, "pulseCount": 20, "timeRemaining": 30, "formattedDuration": "00:45:00" }
```

### POST /api/coin-slot/finalize
```json
{ "success": true, "message": "Access granted!", "batch": {...}, "formattedDuration": "01:20:00" }
```

### POST /api/coin-slot/cancel
```json
{ "success": true, "message": "Session cancelled" }
```

## 5. Acceptance Criteria

- [ ] Coin acceptor disabled on page load
- [ ] "Insert Coin" button enables acceptor + acquires lock + starts 30s timer
- [ ] Button changes to "DONE PAYING (XXs)" with live countdown
- [ ] Coins only accepted when `accepting=true` AND lock owned by current client
- [ ] Each coin insert resets timer to 30s
- [ ] "DONE PAYING" finalizes, releases lock, disables acceptor
- [ ] Duration shown as HH:MM:SS (e.g., "01:20:00")
- [ ] 30s timeout auto-cancels session, releases lock
- [ ] Other users see disabled button with "Another user is inserting coins (XXs)"
- [ ] When lock released, other users' buttons re-enable automatically
- [ ] Session Status hidden by default, toggleable via ℹ️ icon

## 6. Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Race condition on lock acquisition | Atomic check-and-set in backend |
| Client disconnects without cancel | 30s timeout auto-cleans |
| Multiple tabs same user | Use IP+UA hash as lock key |
| Timer drift between client/server | Server-authoritative `lockExpiresAt` |
| Hardware daemon ignores `accepting` | Daemon must poll `/status` for `accepting` flag |

---

*Plan pending approval. Once approved, begin Phase A (Backend).*