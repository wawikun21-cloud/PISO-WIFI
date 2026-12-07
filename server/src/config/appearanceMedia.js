const path = require("path")

const MB = 1024 * 1024

// Uploads are stored outside any web root. They are only reachable through the
// /api/appearance/media route, which checks the file name first.
const UPLOAD_DIR =
  process.env.UPLOAD_DIR || path.join(__dirname, "..", "..", "data", "uploads")

const IMAGE_MAX_BYTES = 5 * MB
const VIDEO_MAX_BYTES = 15 * MB
const LOGO_MAX_BYTES = 2 * MB

// The largest file any purpose may send. multer stops reading at this size.
const ABSOLUTE_MAX_BYTES = VIDEO_MAX_BYTES

// Which detected file types each upload purpose may use. SVG is deliberately
// absent because it can carry scripts.
const PURPOSES = {
  logo: {
    mimeTypes: ["image/png", "image/jpeg", "image/webp"],
    maxBytes: { image: LOGO_MAX_BYTES },
  },
  background: {
    mimeTypes: [
      "image/png",
      "image/jpeg",
      "image/webp",
      "image/gif",
      "video/mp4",
      "video/webm",
    ],
    maxBytes: { image: IMAGE_MAX_BYTES, video: VIDEO_MAX_BYTES },
  },
}

// Files that were uploaded but never saved into a setting are removed after
// this long.
const ORPHAN_GRACE_MINUTES = 60

const STORED_NAME_PATTERN = /^[0-9a-f]{32}\.(png|jpg|webp|gif|mp4|webm)$/

module.exports = {
  UPLOAD_DIR,
  ABSOLUTE_MAX_BYTES,
  PURPOSES,
  ORPHAN_GRACE_MINUTES,
  STORED_NAME_PATTERN,
}
