const { z } = require("zod")
const { UPLOAD_DIR, STORED_NAME_PATTERN } = require("../config/appearanceMedia")
const {
  AppearanceError,
  getAppearance,
  createMedia,
  saveBranding,
  savePageAppearance,
  deleteStaleUploads,
} = require("../services/appearanceService")

const mediaId = z.number().int().positive().nullable()

// Names are shown as plain text by the client. Angle brackets and control
// characters are refused so a name can never look like markup.
const siteName = z
  .string()
  .trim()
  .min(1)
  .max(60)
  .regex(/^[^\u0000-\u001f\u007f<>]+$/)

const brandingSchema = z.strictObject({
  siteName: siteName.nullable(),
  logoMediaId: mediaId,
})

const pageAppearanceSchema = z.strictObject({
  themeMode: z.enum(["light", "dark", "system"]),
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .transform((value) => value.toLowerCase())
    .nullable(),
  overlayOpacity: z.number().int().min(0).max(90),
  overlayBlur: z.number().int().min(0).max(24),
  backgroundDesktopMediaId: mediaId,
  backgroundMobileMediaId: mediaId,
})

const pageParamSchema = z.enum(["customer", "admin"])
const purposeSchema = z.enum(["logo", "background"])

function fail(res, status, message) {
  return res.status(status).json({ success: false, message })
}

// Known problems become a clear 4xx. Anything else is logged and hidden.
function handleError(res, error, fallbackMessage) {
  if (error instanceof AppearanceError) {
    return fail(res, error.status, error.message)
  }
  console.error(`${fallbackMessage}:`, error.message)
  return fail(res, 500, fallbackMessage)
}

// Public: the Customer and Admin pages need this before anyone has logged in.
// It exposes only display settings and media URLs.
async function getPublicAppearance(req, res) {
  try {
    const appearance = await getAppearance()
    res.set("Cache-Control", "no-cache")
    return res.status(200).json({ success: true, ...appearance })
  } catch (error) {
    return handleError(res, error, "Unable to load the appearance settings.")
  }
}

async function uploadMedia(req, res) {
  const purpose = purposeSchema.safeParse(req.body?.purpose)
  if (!purpose.success) {
    return fail(res, 400, "Choose what the file is for: logo or background.")
  }
  if (!req.file) {
    return fail(res, 400, "Choose a file to upload.")
  }

  try {
    const media = await createMedia({
      buffer: req.file.buffer,
      purpose: purpose.data,
      adminId: req.admin.id,
    })
    // Housekeeping must never make the upload itself fail.
    deleteStaleUploads().catch((error) =>
      console.error("Upload cleanup failed:", error.message),
    )
    return res.status(201).json({ success: true, media })
  } catch (error) {
    return handleError(res, error, "Unable to save the uploaded file.")
  }
}

async function updateBranding(req, res) {
  const parsed = brandingSchema.safeParse(req.body)
  if (!parsed.success) {
    return fail(res, 400, "Invalid branding data.")
  }

  try {
    await saveBranding(parsed.data, req.admin.id)
    return res.status(200).json({ success: true, ...(await getAppearance()) })
  } catch (error) {
    return handleError(res, error, "Unable to save the branding.")
  }
}

async function updatePageAppearance(req, res) {
  const page = pageParamSchema.safeParse(req.params.page)
  const parsed = pageAppearanceSchema.safeParse(req.body)
  if (!page.success || !parsed.success) {
    return fail(res, 400, "Invalid appearance data.")
  }

  try {
    await savePageAppearance(page.data, parsed.data, req.admin.id)
    return res.status(200).json({ success: true, ...(await getAppearance()) })
  } catch (error) {
    return handleError(res, error, "Unable to save the appearance.")
  }
}

// Public: serves an uploaded file. Only names this app generated are accepted,
// so a request can never reach another file on the server.
function serveMedia(req, res) {
  const { filename } = req.params
  if (!STORED_NAME_PATTERN.test(filename)) {
    return fail(res, 404, "File not found.")
  }

  return res.sendFile(
    filename,
    {
      root: UPLOAD_DIR,
      dotfiles: "deny",
      // Names are random and never reused, so browsers may cache for good.
      maxAge: "365d",
      immutable: true,
      headers: {
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    },
    (error) => {
      if (!error || res.headersSent) {
        return undefined
      }
      const status =
        error.statusCode >= 400 && error.statusCode < 500
          ? error.statusCode
          : 500
      const messages = {
        404: "File not found.",
        416: "That part of the file does not exist.",
      }
      return fail(
        res,
        status,
        messages[status] ??
          (status === 500 ? "Unable to read the file." : "Bad request."),
      )
    },
  )
}

module.exports = {
  getPublicAppearance,
  uploadMedia,
  updateBranding,
  updatePageAppearance,
  serveMedia,
}
