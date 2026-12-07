// Tiny but structurally valid file headers for each supported type. They are
// enough for the server's content check, and small enough to build in tests.

function pad(buffer, size) {
  return Buffer.concat([
    buffer,
    Buffer.alloc(Math.max(0, size - buffer.length)),
  ])
}

function png(size = 64) {
  const header = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Buffer.from([0x00, 0x00, 0x00, 0x0d]),
    Buffer.from("IHDR", "latin1"),
  ])
  return pad(header, size)
}

function jpeg(size = 64) {
  return pad(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]), size)
}

function gif(size = 64) {
  return pad(Buffer.from("GIF89a", "latin1"), size)
}

function webp(size = 64) {
  const header = Buffer.concat([
    Buffer.from("RIFF", "latin1"),
    Buffer.from([0x24, 0x00, 0x00, 0x00]),
    Buffer.from("WEBPVP8 ", "latin1"),
  ])
  return pad(header, size)
}

function mp4(size = 64, brand = "isom") {
  const header = Buffer.concat([
    Buffer.from([0x00, 0x00, 0x00, 0x18]),
    Buffer.from("ftyp", "latin1"),
    Buffer.from(brand, "latin1"),
  ])
  return pad(header, size)
}

function webm(size = 64, docType = "webm") {
  const header = Buffer.concat([
    Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x82, 0x84]),
    Buffer.from(docType, "latin1"),
  ])
  return pad(header, size)
}

module.exports = { png, jpeg, gif, webp, mp4, webm }
