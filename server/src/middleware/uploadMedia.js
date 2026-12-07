const multer = require("multer")
const { ABSOLUTE_MAX_BYTES } = require("../config/appearanceMedia")

// The file is held in memory so nothing reaches the disk until its real type
// has been checked. One file, a few small text fields, hard size cap.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: ABSOLUTE_MAX_BYTES,
    files: 1,
    fields: 4,
    parts: 6,
  },
}).single("file")

function parseUpload(req, res, next) {
  if (!req.is("multipart/form-data")) {
    return res.status(415).json({
      success: false,
      message: "Send the file as multipart/form-data.",
    })
  }

  return upload(req, res, (error) => {
    if (!error) {
      return next()
    }
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({
        success: false,
        message: "That file is too large.",
      })
    }
    return res.status(400).json({
      success: false,
      message: "The upload could not be read.",
    })
  })
}

module.exports = { parseUpload }
