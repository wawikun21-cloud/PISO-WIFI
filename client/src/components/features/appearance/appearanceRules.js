// Upload rules, copied from the server so people get instant feedback. They
// are only a convenience: the server checks the real file contents and size
// again and has the final say.

const MB = 1024 * 1024

export const LOGO_RULES = {
  purpose: "logo",
  accept: "image/png,image/jpeg,image/webp",
  mimeTypes: ["image/png", "image/jpeg", "image/webp"],
  maxBytes: { image: 2 * MB },
  description: "PNG, JPEG or WebP, up to 2 MB",
}

export const BACKGROUND_RULES = {
  purpose: "background",
  accept: "image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm",
  mimeTypes: [
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif",
    "video/mp4",
    "video/webm",
  ],
  maxBytes: { image: 5 * MB, video: 15 * MB },
  description: "PNG, JPEG, WebP or GIF up to 5 MB, MP4 or WebM up to 15 MB",
}

// Returns an error message, or null when the file looks acceptable.
export function checkFileBeforeUpload(file, rules) {
  if (!rules.mimeTypes.includes(file.type)) {
    return `That file type is not allowed. Use ${rules.description}.`
  }
  const kind = file.type.startsWith("video/") ? "video" : "image"
  const limit = rules.maxBytes[kind]
  if (file.size > limit) {
    return `That file is too large. The limit is ${limit / MB} MB for this type.`
  }
  return null
}
