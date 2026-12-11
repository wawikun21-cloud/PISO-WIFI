# Plan: Coupon Code Display & QR Code Generation

## Objective
Enhance the Admin Dashboard to display generated coupon codes (hidden by default with toggle) and add QR code generation for each coupon. QR codes should redirect users to the Customer Portal with the coupon code pre-filled.

---

## Current State Analysis

### AdminDashboardPage.jsx (client/src/components/features/admin/AdminDashboardPage.jsx)
- **Coupon Generation**: Calls `POST /api/coupons/batches` with batchName, quantity, durationSeconds
- **API Response**: Returns `{ coupons: ["CODE1", "CODE2", ...] }` - codes ARE returned but not displayed
- **Current UI**: Shows success message "Generated N coupons. Copy them now; plaintext codes are not stored." but no way to actually copy them
- **State**: `message`, `loading`, `form`, `batches`, `coupons`, `selectedBatchId`

### CustomerPortalPage.jsx (client/src/components/features/customer/CustomerPortalPage.jsx)
- **Route**: `/` and `/customer`
- **Input**: Manual coupon code entry via form with Zod validation
- **No QR Scanner**: Currently no QR code scanning capability
- **No Query Param Handling**: Doesn't read `?code=XXX` from URL

### Dependencies
- `qrcode` v1.5.4 already installed in client/package.json

---

## Implementation Plan

### Phase 1: Admin Dashboard - Coupon Code Display & QR Generation

#### 1.1 Add State for Generated Codes
- Add `generatedCodes` state to store the array of coupon codes from the API response
- Add `showCodes` boolean state for toggle visibility (default: false)

#### 1.2 Create QRCode Component
- New file: `client/src/components/features/admin/CouponQRCode.jsx`
- Uses `qrcode` library to generate QR codes as SVG/Data URL
- QR code data: `${window.location.origin}/?code=${couponCode}`
- Props: `couponCode`, `size` (default 128), `showCode` (boolean)

#### 1.3 Create CouponCodeDisplay Component
- New file: `client/src/components/features/admin/CouponCodeDisplay.jsx`
- Displays coupon codes in a collapsible section
- Each code shows:
  - Copy button (copies to clipboard)
  - QR code (generated via CouponQRCode component)
  - Code text (monospace, hidden by default, revealed on click)
- "Show/Hide All Codes" toggle button

#### 1.4 Modify handleGenerate in AdminDashboardPage.jsx
- Store `data.coupons` in `generatedCodes` state after successful generation
- Reset `showCodes` to true when new codes are generated
- Clear `generatedCodes` when navigating away or generating new batch

#### 1.5 Update AdminDashboardPage JSX
- Add CouponCodeDisplay component after the generation form
- Pass `generatedCodes` and `onClear` (resets state) as props

---

### Phase 2: Customer Portal - Query Parameter Support

#### 2.1 Add useSearchParams Hook
- Import `useSearchParams` from `react-router-dom`
- Read `code` query parameter on mount
- Pre-fill the coupon code input if `code` param exists
- Optionally auto-submit or focus the field

#### 2.2 Update CustomerPortalPage.jsx
- Add `useSearchParams` hook
- Initialize `code` state from URL param: `const [code, setCode] = useState(searchParams.get("code") || "")`
- Clear URL param after reading (optional: `searchParams.delete("code")` with `replace`)

---

### Phase 3: (Optional) QR Code Scanner in Customer Portal

#### 3.1 Add QR Scanner Library
- Consider `html5-qrcode` or `@zxing/library` for camera-based scanning
- Add as dependency if not present

#### 3.2 Create QRScanner Component
- New file: `client/src/components/features/customer/QRScanner.jsx`
- Camera permission handling
- Scans QR codes, extracts coupon code
- Calls `onScan` callback with code

#### 3.3 Integrate into CustomerPortalPage
- Add "Scan QR Code" button next to manual entry
- Toggle camera view
- On successful scan, populate code field and optionally auto-submit

---

## File Changes Summary

### New Files
1. `client/src/components/features/admin/CouponQRCode.jsx` - QR code generator component
2. `client/src/components/features/admin/CouponCodeDisplay.jsx` - Collapsible coupon code list with QR codes
3. (Optional) `client/src/components/features/customer/QRScanner.jsx` - Camera-based QR scanner

### Modified Files
1. `client/src/components/features/admin/AdminDashboardPage.jsx` - Add state, integrate CouponCodeDisplay
2. `client/src/components/features/customer/CustomerPortalPage.jsx` - Add useSearchParams for code pre-fill

---

## Technical Details

### QR Code Data Format
```
${window.location.origin}/?code=WIFI-1234-ABCD
```
- Uses `window.location.origin` for portability across dev/prod
- Redirects to customer portal root with code pre-filled

### Security Considerations
- Coupon codes are only shown once after generation (as per current design)
- QR codes contain the same code - treat as sensitive
- Admin must be authenticated (ProtectedRoute already in place)
- No codes stored in localStorage or logged

### UI/UX Guidelines
- Follow shadcn/ui conventions (Button, Card, Collapsible)
- Tailwind CSS for styling
- Mobile-first responsive design
- Accessible: proper ARIA labels, keyboard navigation
- Dark mode support via CSS variables

---

## Testing Strategy

### Unit Tests
- CouponQRCode: renders SVG with correct data
- CouponCodeDisplay: toggles visibility, copies to clipboard
- CustomerPortalPage: reads query param, pre-fills input

### Integration Tests
- Admin generates batch → codes displayed → QR codes scan correctly → Customer Portal pre-fills code

### E2E Tests
- Add to `e2e/projects.spec.ts` or new spec file

---

## Acceptance Criteria

1. ✅ After generating coupons, admin sees "Show Codes" button
2. ✅ Clicking "Show Codes" reveals list of all generated codes with copy buttons
3. ✅ Each code has a QR code that encodes the portal URL with the code
4. ✅ Scanning QR code (or visiting URL) opens Customer Portal with code pre-filled
5. ✅ Codes are hidden by default (security)
6. ✅ "Copy" button works and shows feedback
7. ✅ Mobile responsive layout

---

## Implementation Order

1. Create `CouponQRCode.jsx` component
2. Create `CouponCodeDisplay.jsx` component
3. Modify `AdminDashboardPage.jsx` to use new components
4. Modify `CustomerPortalPage.jsx` to handle `?code=` query param
5. (Optional) Add QR Scanner to Customer Portal
6. Test end-to-end flow
7. Run linting, formatting, type checks

---

## Dependencies Check

- ✅ `qrcode` v1.5.4 - already installed
- ⚠️ `html5-qrcode` or `@zxing/library` - needed for optional scanner (not installed)
- ✅ `react-router-dom` - available for `useSearchParams`
- ✅ `lucide-react` - icons available (Copy, QrCode, Eye, EyeOff)

---

## Notes

- The API already returns plaintext codes in the response (`coupons: coupons.map(c => c.code)`)
- Current message says "Copy them now; plaintext codes are not stored" but provides no way to copy
- This plan addresses that gap directly
- QR codes provide alternative redemption path for mobile users