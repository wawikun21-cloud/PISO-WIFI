# Appearance API (branding, background, theme)

Administrators manage the **name and logo** (shared) and the **background and
theme** of the Customer page and the admin pages (separate) at
`/admin/appearance`.

## Data

| Table | Holds |
| --- | --- |
| `appearance_media` | One row per uploaded file: random stored name, purpose (`logo` / `background`), kind, MIME type, size |
| `branding_settings` | One row (`id = 1`): `site_name`, `logo_media_id` |
| `page_appearance` | One row per page (`customer`, `admin`): theme mode, accent color, overlay opacity (0-90), overlay blur (0-24), desktop and mobile background |

Migration: `sql/003_create_appearance_tables.sql` (run `npm run migrate`; it is
safe to run again). Deleting a media row sets references to `NULL`, which means
"use the built-in default".

## Endpoints

All responses use `{ success, ... }`. Errors use `{ success: false, message }`.

| Method and path | Who | Purpose |
| --- | --- | --- |
| `GET /api/appearance` | Public | Current branding and both pages' settings. Media appear as `{ id, url, kind, mimeType }` |
| `GET /api/appearance/media/:filename` | Public | Streams an uploaded file (supports `Range`) |
| `POST /api/appearance/media` | Admin | Multipart upload. Fields: `purpose` (`logo` or `background`) and `file`. Answers `201 { media }` |
| `PUT /api/appearance/branding` | Admin | Body `{ siteName: string \| null, logoMediaId: number \| null }` |
| `PUT /api/appearance/pages/:page` | Admin | `:page` is `customer` or `admin`. Body `{ themeMode, accentColor, overlayOpacity, overlayBlur, backgroundDesktopMediaId, backgroundMobileMediaId }` |

Admin routes need the admin cookie and a matching `Origin` header, exactly like
the coupon routes. Unknown body fields are rejected (`400`).

Status codes: `400` invalid data or an unusable file id, `401` not logged in,
`403` wrong origin, `413` file too large, `415` unsupported file type or body,
`429` too many uploads.

## Upload rules

| Purpose | Types | Limit |
| --- | --- | --- |
| `logo` | PNG, JPEG, WebP | 2 MB |
| `background` | PNG, JPEG, WebP, GIF | 5 MB |
| `background` | MP4, WebM | 15 MB |

- The type is decided by reading the file's first bytes (`src/utils/mediaSniffer.js`).
  The file name and the browser's Content-Type are ignored.
- SVG is not allowed because it can contain scripts.
- Files are saved as `<32 random hex>.<ext>` in `UPLOAD_DIR`
  (default `data/uploads`, git-ignored), which is **not** a public folder.
  They are served only by the media route, which accepts nothing but names in
  that exact format, and sends `X-Content-Type-Options: nosniff` plus a
  sandboxing `Content-Security-Policy`.
- Files that are replaced or removed are deleted once nothing uses them.
  Uploads that were never saved are deleted after 60 minutes.
- The server does not decode or re-encode media. A file can have a valid header
  and still be a broken picture; it will simply not display.

## Deployment notes

- Keep `UPLOAD_DIR` on storage that survives deploys and restarts, and include it
  in backups. On Hostinger, set it to a folder outside `public_html`.
- If a reverse proxy sits in front of Node (nginx, Hostinger proxy), allow
  request bodies of at least 16 MB (`client_max_body_size 16m;` for nginx),
  or video uploads fail before reaching the app.
- Hotspot visitors download backgrounds before they are online. Prefer small
  files; the page skips video for visitors with data-saver on.
- `UPLOAD_RATE_LIMIT` (default 30 per 15 minutes per IP) limits uploads.

## Known gaps (existing behavior, not changed here)

- Admin sessions last 8 hours with no refresh token; the project rules ask for a
  15-minute token plus refresh.
- State-changing admin requests are protected by `SameSite=Strict` cookies and an
  `Origin` check, not by CSRF tokens.

## Startup migrations (`MIGRATION_RUN=true`)

Set `MIGRATION_RUN=true` in `.env` and the server applies any new files from
`sql/` before it starts listening. Only the exact word `true` enables it.

- Each file runs once. Applied names are stored in the `schema_migrations`
  table (created automatically). Files run in name order.
- A lock (`GET_LOCK`) makes two servers starting together take turns.
- If a migration fails, the error is logged and the server exits with code 1
  instead of running on a half-updated database.
- MySQL cannot roll back table changes. A file that fails midway is not
  recorded and runs again from its first statement next time, so write
  migrations that are safe to repeat (`CREATE TABLE IF NOT EXISTS`).
- The database user needs CREATE/ALTER rights. Many teams enable this in
  development and run `npm run migrate` as a deploy step in production.
- `npm run migrate` uses the same code and still works on its own.
- Upgrading an existing database: the first run re-executes the existing
  files once (all use `IF NOT EXISTS`) and then records them.
