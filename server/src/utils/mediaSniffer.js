// Works out what a file really is by reading its first bytes. The file name
// and the browser's Content-Type are never trusted.

const MP4_BRANDS = new Set([
  "isom",
  "iso2",
  "iso3",
  "iso4",
  "iso5",
  "iso6",
  "mp41",
  "mp42",
  "avc1",
  "dash",
  "M4V ",
])

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
])
const EBML_SIGNATURE = Buffer.from([0x1a, 0x45, 0xdf, 0xa3])
const DOC_TYPE_ID = Buffer.from([0x42, 0x82])

function startsWith(buffer, signature, offset = 0) {
  return (
    buffer.length >= offset + signature.length &&
    buffer.subarray(offset, offset + signature.length).equals(signature)
  )
}

function ascii(buffer, start, end) {
  return buffer.subarray(start, end).toString("latin1")
}

function describe(mime, extension, kind) {
  return { mime, extension, kind }
}

// Matroska (.mkv) files share the EBML header with WebM, so the DocType
// element (id 0x4282, then a one-byte length) must say "webm".
function hasWebmDocType(buffer) {
  const header = buffer.subarray(0, 64)
  const docTypeIndex = header.indexOf(DOC_TYPE_ID)
  if (docTypeIndex === -1) {
    return false
  }
  const length = header[docTypeIndex + DOC_TYPE_ID.length] & 0x7f
  const start = docTypeIndex + DOC_TYPE_ID.length + 1
  return ascii(header, start, start + length) === "webm"
}

// Returns { mime, extension, kind } for a supported file, or null.
function sniffMedia(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null
  }

  if (startsWith(buffer, PNG_SIGNATURE) && ascii(buffer, 12, 16) === "IHDR") {
    return describe("image/png", "png", "image")
  }

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return describe("image/jpeg", "jpg", "image")
  }

  const gifHeader = ascii(buffer, 0, 6)
  if (gifHeader === "GIF87a" || gifHeader === "GIF89a") {
    return describe("image/gif", "gif", "image")
  }

  if (ascii(buffer, 0, 4) === "RIFF" && ascii(buffer, 8, 12) === "WEBP") {
    return describe("image/webp", "webp", "image")
  }

  if (ascii(buffer, 4, 8) === "ftyp" && MP4_BRANDS.has(ascii(buffer, 8, 12))) {
    return describe("video/mp4", "mp4", "video")
  }

  if (startsWith(buffer, EBML_SIGNATURE) && hasWebmDocType(buffer)) {
    return describe("video/webm", "webm", "video")
  }

  return null
}

module.exports = { sniffMedia }
