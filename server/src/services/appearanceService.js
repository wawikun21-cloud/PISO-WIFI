const crypto = require("crypto")
const fs = require("fs/promises")
const path = require("path")
const pool = require("../config/database")
const {
  UPLOAD_DIR,
  PURPOSES,
  ORPHAN_GRACE_MINUTES,
} = require("../config/appearanceMedia")
const { sniffMedia } = require("../utils/mediaSniffer")

const MEDIA_URL_PREFIX = "/api/appearance/media/"
const PAGES = ["customer", "admin"]

const DEFAULT_PAGE = {
  themeMode: "system",
  accentColor: null,
  overlayOpacity: 0,
  overlayBlur: 0,
  backgroundDesktop: null,
  backgroundMobile: null,
}

// Errors the controller can turn into a 4xx response.
class AppearanceError extends Error {
  constructor(message, status = 400) {
    super(message)
    this.name = "AppearanceError"
    this.status = status
  }
}

function toMedia(id, storedName, kind, mimeType) {
  if (!id) {
    return null
  }
  return {
    id: Number(id),
    url: `${MEDIA_URL_PREFIX}${storedName}`,
    kind,
    mimeType,
  }
}

// ---------------------------------------------------------------- reading

async function getAppearance() {
  const [brandingRows] = await pool.execute(
    `SELECT b.site_name, m.id AS media_id, m.stored_name, m.kind, m.mime_type
     FROM branding_settings b
     LEFT JOIN appearance_media m ON m.id = b.logo_media_id
     WHERE b.id = 1
     LIMIT 1`,
  )
  const [pageRows] = await pool.execute(
    `SELECT p.page, p.theme_mode, p.accent_color, p.overlay_opacity,
            p.overlay_blur,
            d.id AS desktop_id, d.stored_name AS desktop_name,
            d.kind AS desktop_kind, d.mime_type AS desktop_mime,
            n.id AS mobile_id, n.stored_name AS mobile_name,
            n.kind AS mobile_kind, n.mime_type AS mobile_mime
     FROM page_appearance p
     LEFT JOIN appearance_media d ON d.id = p.background_desktop_media_id
     LEFT JOIN appearance_media n ON n.id = p.background_mobile_media_id`,
  )

  const branding = brandingRows[0]
  const pages = {}
  for (const page of PAGES) {
    pages[page] = { ...DEFAULT_PAGE }
  }
  for (const row of pageRows) {
    pages[row.page] = {
      themeMode: row.theme_mode,
      accentColor: row.accent_color,
      overlayOpacity: row.overlay_opacity,
      overlayBlur: row.overlay_blur,
      backgroundDesktop: toMedia(
        row.desktop_id,
        row.desktop_name,
        row.desktop_kind,
        row.desktop_mime,
      ),
      backgroundMobile: toMedia(
        row.mobile_id,
        row.mobile_name,
        row.mobile_kind,
        row.mobile_mime,
      ),
    }
  }

  return {
    branding: {
      siteName: branding?.site_name ?? null,
      logo: branding
        ? toMedia(
            branding.media_id,
            branding.stored_name,
            branding.kind,
            branding.mime_type,
          )
        : null,
    },
    pages,
  }
}

// ---------------------------------------------------------------- uploads

// Checks the real file content against the rules for the chosen purpose,
// writes it under a random name, and records it. Returns the media object.
async function createMedia({ buffer, purpose, adminId }) {
  const rules = PURPOSES[purpose]
  if (!rules) {
    throw new AppearanceError("Unknown upload purpose.")
  }

  const detected = sniffMedia(buffer)
  if (!detected || !rules.mimeTypes.includes(detected.mime)) {
    throw new AppearanceError(
      purpose === "logo"
        ? "The logo must be a PNG, JPEG, or WebP image."
        : "Unsupported file. Use PNG, JPEG, WebP, GIF, MP4, or WebM.",
      415,
    )
  }
  const maxBytes = rules.maxBytes[detected.kind]
  if (buffer.length > maxBytes) {
    throw new AppearanceError(
      `That file is too large. The limit is ${Math.round(maxBytes / (1024 * 1024))} MB for this type.`,
      413,
    )
  }

  const storedName = `${crypto.randomBytes(16).toString("hex")}.${detected.extension}`
  await fs.mkdir(UPLOAD_DIR, { recursive: true, mode: 0o750 })
  const filePath = path.join(UPLOAD_DIR, storedName)

  try {
    // "wx" refuses to overwrite, so a name collision can never replace a file.
    await fs.writeFile(filePath, buffer, { flag: "wx", mode: 0o640 })
    const [result] = await pool.execute(
      `INSERT INTO appearance_media
       (stored_name, purpose, kind, mime_type, byte_size, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        storedName,
        purpose,
        detected.kind,
        detected.mime,
        buffer.length,
        adminId,
      ],
    )
    return toMedia(result.insertId, storedName, detected.kind, detected.mime)
  } catch (error) {
    // A half-written file or a file without a database row must not stay.
    await fs.unlink(filePath).catch(() => {})
    throw error
  }
}

// ------------------------------------------------------------- orphan cleanup

// Deletes a media row and its file, but only when nothing references it.
async function deleteMediaIfUnused(mediaId) {
  const [rows] = await pool.execute(
    "SELECT stored_name FROM appearance_media WHERE id = ? LIMIT 1",
    [mediaId],
  )
  if (rows.length !== 1) {
    return false
  }

  const [result] = await pool.execute(
    `DELETE FROM appearance_media
     WHERE id = ?
       AND NOT EXISTS (SELECT 1 FROM branding_settings WHERE logo_media_id = ?)
       AND NOT EXISTS (
         SELECT 1 FROM page_appearance
         WHERE background_desktop_media_id = ? OR background_mobile_media_id = ?
       )`,
    [mediaId, mediaId, mediaId, mediaId],
  )
  if (result.affectedRows !== 1) {
    return false
  }
  await fs.unlink(path.join(UPLOAD_DIR, rows[0].stored_name)).catch((error) => {
    if (error.code !== "ENOENT") {
      console.error("Could not delete an unused upload:", error.message)
    }
  })
  return true
}

async function deleteStaleUploads() {
  const [rows] = await pool.execute(
    `SELECT id FROM appearance_media
     WHERE created_at < (CURRENT_TIMESTAMP - INTERVAL ? MINUTE)`,
    [ORPHAN_GRACE_MINUTES],
  )
  for (const row of rows) {
    await deleteMediaIfUnused(row.id)
  }
}

// ---------------------------------------------------------------- writing

async function assertMedia(connection, mediaId, purpose) {
  if (mediaId === null) {
    return
  }
  const [rows] = await connection.execute(
    "SELECT purpose FROM appearance_media WHERE id = ? LIMIT 1 LOCK IN SHARE MODE",
    [mediaId],
  )
  if (rows.length !== 1 || rows[0].purpose !== purpose) {
    throw new AppearanceError(
      "One of the selected files is no longer available. Please upload it again.",
    )
  }
}

// Runs `work` in a transaction, then removes any files that are no longer
// used. `work` returns the ids that may have become unused.
async function runTransaction(work) {
  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    const replacedIds = await work(connection)
    await connection.commit()
    return replacedIds
  } catch (error) {
    await connection.rollback().catch(() => {})
    throw error
  } finally {
    connection.release()
  }
}

const DEADLOCK_ERROR_NUMBER = 1213

async function withTransaction(work) {
  let replacedIds
  try {
    replacedIds = await runTransaction(work)
  } catch (error) {
    // Two first-time saves at once can lock each other out. The loser can
    // safely start again from the beginning.
    if (error.errno !== DEADLOCK_ERROR_NUMBER) {
      throw error
    }
    replacedIds = await runTransaction(work)
  }

  // The settings are already saved. A failure while tidying up old files is
  // only logged, so it cannot turn a successful save into an error.
  for (const mediaId of replacedIds) {
    try {
      await deleteMediaIfUnused(mediaId)
    } catch (error) {
      console.error("Could not remove a replaced upload:", error.message)
    }
  }
}

async function saveBranding({ siteName, logoMediaId }, adminId) {
  await withTransaction(async (connection) => {
    await assertMedia(connection, logoMediaId, "logo")
    const [current] = await connection.execute(
      "SELECT logo_media_id FROM branding_settings WHERE id = 1 FOR UPDATE",
    )
    await connection.execute(
      `INSERT INTO branding_settings (id, site_name, logo_media_id, updated_by)
       VALUES (1, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         site_name = VALUES(site_name),
         logo_media_id = VALUES(logo_media_id),
         updated_by = VALUES(updated_by)`,
      [siteName, logoMediaId, adminId],
    )
    const previous = current[0]?.logo_media_id
    return previous && previous !== logoMediaId ? [previous] : []
  })
}

async function savePageAppearance(page, values, adminId) {
  await withTransaction(async (connection) => {
    await assertMedia(connection, values.backgroundDesktopMediaId, "background")
    await assertMedia(connection, values.backgroundMobileMediaId, "background")
    const [current] = await connection.execute(
      `SELECT background_desktop_media_id, background_mobile_media_id
       FROM page_appearance WHERE page = ? FOR UPDATE`,
      [page],
    )
    await connection.execute(
      `INSERT INTO page_appearance
       (page, theme_mode, accent_color, overlay_opacity, overlay_blur,
        background_desktop_media_id, background_mobile_media_id, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         theme_mode = VALUES(theme_mode),
         accent_color = VALUES(accent_color),
         overlay_opacity = VALUES(overlay_opacity),
         overlay_blur = VALUES(overlay_blur),
         background_desktop_media_id = VALUES(background_desktop_media_id),
         background_mobile_media_id = VALUES(background_mobile_media_id),
         updated_by = VALUES(updated_by)`,
      [
        page,
        values.themeMode,
        values.accentColor,
        values.overlayOpacity,
        values.overlayBlur,
        values.backgroundDesktopMediaId,
        values.backgroundMobileMediaId,
        adminId,
      ],
    )

    const kept = new Set([
      values.backgroundDesktopMediaId,
      values.backgroundMobileMediaId,
    ])
    const previous = [
      current[0]?.background_desktop_media_id,
      current[0]?.background_mobile_media_id,
    ]
    return previous.filter((id) => id && !kept.has(id))
  })
}

module.exports = {
  AppearanceError,
  PAGES,
  getAppearance,
  createMedia,
  saveBranding,
  savePageAppearance,
  deleteMediaIfUnused,
  deleteStaleUploads,
}
