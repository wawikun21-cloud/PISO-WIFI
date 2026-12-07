const { sniffMedia } = require("../src/utils/mediaSniffer")
const media = require("./helpers/media")

describe("sniffMedia", () => {
  test.each([
    ["png", media.png(), "image/png", "image"],
    ["jpg", media.jpeg(), "image/jpeg", "image"],
    ["gif", media.gif(), "image/gif", "image"],
    ["webp", media.webp(), "image/webp", "image"],
    ["mp4", media.mp4(), "video/mp4", "video"],
    ["webm", media.webm(), "video/webm", "video"],
  ])("recognizes %s by its content", (extension, buffer, mime, kind) => {
    expect(sniffMedia(buffer)).toEqual({ mime, extension, kind })
  })

  test("accepts GIF87a as well as GIF89a", () => {
    const buffer = media.gif()
    buffer.write("GIF87a", 0, "latin1")
    expect(sniffMedia(buffer).mime).toBe("image/gif")
  })

  test.each([
    ["an empty buffer", Buffer.alloc(0)],
    ["a buffer that is too short", Buffer.from("GIF89a")],
    ["plain text", Buffer.from("hello world, this is not an image")],
    [
      "a Windows executable",
      Buffer.from("MZ\x90\x00".padEnd(64, "\0"), "latin1"),
    ],
    [
      "an SVG with a script",
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>'),
    ],
    [
      "a PNG signature without an IHDR chunk",
      Buffer.concat([
        media.png().subarray(0, 12),
        Buffer.from("XXXX"),
        Buffer.alloc(32),
      ]),
    ],
    ["a QuickTime movie", media.mp4(64, "qt  ")],
    [
      "a Matroska file that is not WebM",
      media.webm(64, "matroska".slice(0, 4)),
    ],
    [
      "a RIFF file that is not WebP",
      Buffer.concat([
        Buffer.from("RIFF"),
        Buffer.alloc(4),
        Buffer.from("WAVE"),
        Buffer.alloc(32),
      ]),
    ],
  ])("rejects %s", (_name, buffer) => {
    expect(sniffMedia(buffer)).toBeNull()
  })

  test("needs the word webm in the DocType element, not just anywhere", () => {
    const wordInWrongPlace = Buffer.concat([
      Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x82, 0x88]),
      Buffer.from("matroska"),
      Buffer.from("webm"),
      Buffer.alloc(32),
    ])
    expect(sniffMedia(wordInWrongPlace)).toBeNull()
  })

  test("rejects values that are not buffers", () => {
    expect(sniffMedia("GIF89a............")).toBeNull()
    expect(sniffMedia(null)).toBeNull()
  })
})
