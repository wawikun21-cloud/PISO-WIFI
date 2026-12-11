const { z } = require("zod")
const pool = require("../config/database")
const {
  generateCouponCode,
  hashCouponCode,
  encryptCouponCode,
  decryptCouponCode,
} = require("../utils/coupon")
const {
  getClientMac,
  allowClient,
  normalizeIp,
} = require("../services/gateway")
const {
  computeDurationFromCoins,
} = require("./coinDenominationController")

const MIN_DURATION_SECONDS = 60
const MAX_DURATION_SECONDS = 30 * 86400

// Schema for legacy format (quantity + optional durationSeconds)
const legacyBatchSchema = z.object({
  batchName: z.string().trim().min(1).max(100),
  quantity: z.number().int().min(1).max(500),
  durationSeconds: z
    .number()
    .int()
    .min(MIN_DURATION_SECONDS)
    .max(MAX_DURATION_SECONDS)
    .optional(),
  redeemBy: z.union([z.string(), z.null()]).optional(),
})

// Schema for new coin-based format (coinBreakdown array)
const coinBreakdownSchema = z.object({
  batchName: z.string().trim().min(1).max(100),
  coinBreakdown: z.array(
    z.object({
      valuePesos: z.number().positive().max(1000),
      quantity: z.number().int().min(1).max(500),
    })
  ).min(1),
  redeemBy: z.union([z.string(), z.null()]).optional(),
})

// Combined schema accepting either format
const generateBatchSchema = z.union([legacyBatchSchema, coinBreakdownSchema])

function toSqlDate(date) {
  return date.toISOString().slice(0, 19).replace("T", " ")
}

function parseRedeemBy(input) {
  if (input === undefined || input === null || input === "") {
    return { value: null }
  }
  const date = new Date(input)
  if (typeof input !== "string" || Number.isNaN(date.getTime())) {
    return { error: "redeemBy must be a valid date and time." }
  }
  if (date.getTime() <= Date.now()) {
    return { error: "The expiration date must be in the future." }
  }
  return { value: toSqlDate(date) }
}

function parseDurationSeconds(input) {
  const seconds = Number(input)
  if (
    typeof input === "boolean" ||
    input === null ||
    input === "" ||
    !Number.isInteger(seconds) ||
    seconds < MIN_DURATION_SECONDS ||
    seconds > MAX_DURATION_SECONDS
  ) {
    return {
      error: "Duration must be between 00:00:01:00 and 30:00:00:00 (DD:HH:MM:SS).",
    }
  }
  return { value: seconds }
}

async function generateCouponBatch(req, res) {
  const parsed = generateBatchSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid batch data.",
    })
  }

  const data = parsed.data
  const { batchName, redeemBy: redeemByInput } = data
  const redeemBy = parseRedeemBy(redeemByInput)
  if (redeemBy.error) {
    return res.status(400).json({ success: false, message: redeemBy.error })
  }

  // Determine if using coin breakdown or legacy format
  const hasCoinBreakdown = Array.isArray(data.coinBreakdown)
  let quantity
  let durationSeconds

  if (hasCoinBreakdown) {
    // New format: compute duration from coin breakdown using configured denominations
    durationSeconds = await computeDurationFromCoins(data.coinBreakdown)
    quantity = data.coinBreakdown.reduce((sum, coin) => sum + coin.quantity, 0)

    if (durationSeconds === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid active coin denominations found for the provided breakdown.",
      })
    }

    // Clamp to min/max bounds
    durationSeconds = Math.min(Math.max(durationSeconds, MIN_DURATION_SECONDS), MAX_DURATION_SECONDS)
  } else {
    // Legacy format: use provided durationSeconds or compute from quantity (1 hour per coin fallback)
    quantity = data.quantity
    durationSeconds = data.durationSeconds
      ? data.durationSeconds
      : Math.min(Math.max(quantity * 3600, MIN_DURATION_SECONDS), MAX_DURATION_SECONDS)
  }

  let connection
  try {
    connection = await pool.getConnection()
    await connection.beginTransaction()

    const [batchResult] = await connection.execute(
      `INSERT INTO coupon_batches
       (batch_name, quantity, duration_seconds, redeem_by, created_by)
       VALUES (?, ?, ?, ?, ?)`,
      [batchName, quantity, durationSeconds, redeemBy.value, req.admin.id]
    )
    const batchId = batchResult.insertId
    const coupons = Array.from({ length: quantity }, () => {
      const code = generateCouponCode()
      return { code, codeHash: hashCouponCode(code) }
    })

    const values = coupons.map((coupon) => [
      batchId,
      coupon.codeHash,
      encryptCouponCode(coupon.code),
      durationSeconds,
      redeemBy.value,
    ])
    await connection.query(
      `INSERT INTO coupons
       (batch_id, code_hash, code_encrypted, duration_seconds, redeem_by)
       VALUES ?`,
      [values]
    )
    await connection.commit()

    return res.status(201).json({
      success: true,
      message: "Coupon batch generated successfully.",
      batch: {
        id: batchId,
        name: batchName,
        quantity,
        durationSeconds,
        timeLimitSeconds: durationSeconds,
        redeemBy: redeemBy.value
          ? new Date(redeemBy.value + "Z").toISOString()
          : null,
      },
      coupons: coupons.map((coupon) => coupon.code),
    })
  } catch (error) {
    if (connection) {
      await connection.rollback()
    }
    console.error("Coupon generation failed:", error.message)
    return res.status(500).json({
      success: false,
      message: "Unable to generate coupons.",
    })
  } finally {
    if (connection) {
      connection.release()
    }
  }
}

async function redeemCoupon(req, res) {
  const redeemSchema = z.object({
    code: z.string().trim().min(10).max(100),
  })
  const parsed = redeemSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Please provide a valid coupon code.",
    })
  }

  let connection
  let transactionStarted = false
  try {
    const codeHash = hashCouponCode(parsed.data.code)
    const clientIp = normalizeIp(req.socket.remoteAddress)
    const clientMac = await getClientMac(clientIp)
    if (!clientMac) {
      return res.status(400).json({
        success: false,
        message: "Connect to the Wi-Fi network, then try again.",
      })
    }

    connection = await pool.getConnection()
    await connection.beginTransaction()
    transactionStarted = true
    const [coupons] = await connection.execute(
      `SELECT id, status, duration_seconds, redeem_by
       FROM coupons
       WHERE code_hash = ?
       FOR UPDATE`,
      [codeHash],
    )
    if (coupons.length !== 1) {
      await connection.rollback()
      transactionStarted = false
      return res.status(404).json({
        success: false,
        message: "Invalid coupon code.",
      })
    }

    const coupon = coupons[0]
    if (coupon.status !== "unused") {
      await connection.rollback()
      transactionStarted = false
      return res.status(409).json({
        success: false,
        message: "This coupon has already been used or is unavailable.",
        status: coupon.status,
      })
    }

    const now = new Date()
    const nowSql = toSqlDate(now)
    if (coupon.redeem_by && new Date(coupon.redeem_by).getTime() <= now.getTime()) {
      await connection.execute(
        "UPDATE coupons SET status = 'expired' WHERE id = ? AND status = 'unused'",
        [coupon.id],
      )
      await connection.commit()
      transactionStarted = false
      return res.status(410).json({
        success: false,
        message: "This coupon has expired.",
      })
    }

    const [active] = await connection.execute(
      `SELECT expires_at
       FROM wifi_sessions
       WHERE client_mac = ? AND status = 'active' AND expires_at > ?
       ORDER BY expires_at DESC
       LIMIT 1
       FOR UPDATE`,
      [clientMac, nowSql],
    )
    const startFrom = active.length
      ? new Date(active[0].expires_at).getTime()
      : now.getTime()
    const expiresAt = new Date(startFrom + coupon.duration_seconds * 1000)
    const expiresAtSql = toSqlDate(expiresAt)

    const [updated] = await connection.execute(
      `UPDATE coupons
       SET status = 'redeemed', redeemed_at = ?
       WHERE id = ? AND status = 'unused'`,
      [nowSql, coupon.id],
    )
    if (updated.affectedRows !== 1) {
      throw new Error("Coupon redemption could not be completed.")
    }

    const [sessionResult] = await connection.execute(
      `INSERT INTO wifi_sessions
       (coupon_id, client_mac, client_ip, status, started_at, expires_at)
       VALUES (?, ?, ?, 'active', ?, ?)`,
      [coupon.id, clientMac, clientIp, nowSql, expiresAtSql],
    )
    await connection.commit()
    transactionStarted = false

    try {
      await allowClient(
        clientMac,
        Math.ceil((expiresAt.getTime() - Date.now()) / 1000),
      )
    } catch (gatewayError) {
      console.error("Granting access failed:", gatewayError.message)
    }

    return res.status(201).json({
      success: true,
      message: "Coupon redeemed successfully.",
      session: {
        id: sessionResult.insertId,
        status: "active",
        durationSeconds: coupon.duration_seconds,
        startedAt: now.toISOString(),
        expiresAt: expiresAt.toISOString(),
      },
    })
  } catch (error) {
    if (connection && transactionStarted) {
      await connection.rollback()
    }
    console.error("Coupon redemption failed:", error.message)
    return res.status(500).json({
      success: false,
      message: "Unable to redeem coupon.",
    })
  } finally {
    if (connection) {
      connection.release()
    }
  }
}

function parsePositiveInteger(value) {
  const number = Number(value)
  return Number.isInteger(number) && number > 0 ? number : null
}

function parsePagination(req, res) {
  const page = Number(req.query.page ?? 1)
  const limit = Number(req.query.limit ?? 20)
  if (!Number.isInteger(page) || page < 1) {
    res.status(400).json({
      success: false,
      message: "page must be a positive integer.",
    })
    return null
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    res.status(400).json({
      success: false,
      message: "limit must be an integer between 1 and 100.",
    })
    return null
  }
  return { page, limit, offset: (page - 1) * limit }
}

function toIsoDate(value) {
  if (!value) {
    return null
  }
  if (value instanceof Date) {
    return value.toISOString()
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

async function listCouponBatches(req, res) {
  const pagination = parsePagination(req, res)
  if (!pagination) {
    return
  }
  try {
    const [countRows] = await pool.execute(
      "SELECT COUNT(*) AS total FROM coupon_batches",
    )
    const total = Number(countRows[0].total || 0)
    const [rows] = await pool.execute(
      `SELECT b.id, b.batch_name, b.quantity, b.duration_seconds,
              b.redeem_by, b.created_by, b.created_at,
              COALESCE(SUM(c.status = 'unused'), 0) AS unused_count,
              COALESCE(SUM(c.status = 'redeemed'), 0) AS redeemed_count,
              COALESCE(SUM(c.status = 'expired'), 0) AS expired_count,
              COALESCE(SUM(c.status = 'revoked'), 0) AS revoked_count,
              COUNT(c.id) AS total_coupons,
              (SELECT t.code_encrypted FROM coupons t
                WHERE t.batch_id = b.id AND t.status = 'unused'
                  AND t.code_encrypted IS NOT NULL
                ORDER BY t.id ASC LIMIT 1) AS thumbnail_encrypted
       FROM coupon_batches b
       LEFT JOIN coupons c ON c.batch_id = b.id
       GROUP BY b.id
       ORDER BY b.id DESC
       LIMIT ? OFFSET ?`,
      [pagination.limit, pagination.offset],
    )
    const batches = rows.map((row) => ({
      id: row.id,
      batchName: row.batch_name,
      quantity: row.quantity,
      durationSeconds: row.duration_seconds,
      timeLimitSeconds: row.duration_seconds,
      redeemBy: toIsoDate(row.redeem_by),
      createdBy: row.created_by,
      createdAt: toIsoDate(row.created_at),
      thumbnailCode: decryptCouponCode(row.thumbnail_encrypted),
      totalCoupons: Number(row.total_coupons || 0),
      statusCounts: {
        unused: Number(row.unused_count || 0),
        redeemed: Number(row.redeemed_count || 0),
        expired: Number(row.expired_count || 0),
        revoked: Number(row.revoked_count || 0),
      },
    }))
    return res.status(200).json({
      success: true,
      batches,
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total,
        totalPages: Math.ceil(total / pagination.limit) || 1,
      },
    })
  } catch (error) {
    console.error("Listing coupon batches failed:", error.message)
    return res.status(500).json({
      success: false,
      message: "Unable to list coupon batches.",
    })
  }
}

async function getCouponBatch(req, res) {
  const batchId = parsePositiveInteger(req.params.batchId)
  if (!batchId) {
    return res.status(400).json({
      success: false,
      message: "A valid batch ID is required.",
    })
  }

  try {
    const [rows] = await pool.execute(
      `SELECT b.id, b.batch_name, b.quantity, b.duration_seconds,
              b.redeem_by, b.created_by, b.created_at,
              a.username AS created_by_username,
              COALESCE(SUM(c.status = 'unused'), 0) AS unused_count,
              COALESCE(SUM(c.status = 'redeemed'), 0) AS redeemed_count,
              COALESCE(SUM(c.status = 'expired'), 0) AS expired_count,
              COALESCE(SUM(c.status = 'revoked'), 0) AS revoked_count,
              COUNT(c.id) AS total_coupons
       FROM coupon_batches b
       LEFT JOIN admin_users a ON a.id = b.created_by
       LEFT JOIN coupons c ON c.batch_id = b.id
       WHERE b.id = ?
       GROUP BY b.id`,
      [batchId],
    )
    if (rows.length !== 1) {
      return res.status(404).json({
        success: false,
        message: "Coupon batch not found.",
      })
    }

    const row = rows[0]
    return res.status(200).json({
      success: true,
      batch: {
        id: row.id,
        batchName: row.batch_name,
        quantity: row.quantity,
        durationSeconds: row.duration_seconds,
        timeLimitSeconds: row.duration_seconds,
        redeemBy: toIsoDate(row.redeem_by),
        createdBy: row.created_by,
        createdByUsername: row.created_by_username || null,
        createdAt: toIsoDate(row.created_at),
        totalCoupons: Number(row.total_coupons || 0),
        statusCounts: {
          unused: Number(row.unused_count || 0),
          redeemed: Number(row.redeemed_count || 0),
          expired: Number(row.expired_count || 0),
          revoked: Number(row.revoked_count || 0),
        },
      },
    })
  } catch (error) {
    console.error("Getting coupon batch failed:", error.message)
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve coupon batch.",
    })
  }
}

async function listBatchCoupons(req, res) {
  const batchId = parsePositiveInteger(req.params.batchId)
  if (!batchId) {
    return res.status(400).json({
      success: false,
      message: "A valid batch ID is required.",
    })
  }
  const pagination = parsePagination(req, res)
  if (!pagination) {
    return
  }

  const statusFilter = req.query.status
  const statuses = ["unused", "redeemed", "expired", "revoked"]
  if (statusFilter && !statuses.includes(statusFilter)) {
    return res.status(400).json({
      success: false,
      message: "status must be one of: unused, redeemed, expired, revoked.",
    })
  }

  try {
    const [batchRows] = await pool.execute(
      "SELECT id FROM coupon_batches WHERE id = ? LIMIT 1",
      [batchId],
    )
    if (batchRows.length !== 1) {
      return res.status(404).json({
        success: false,
        message: "Coupon batch not found.",
      })
    }

    const params = [batchId]
    let whereClause = "WHERE batch_id = ?"
    if (statusFilter) {
      whereClause += " AND status = ?"
      params.push(statusFilter)
    }
    const [countRows] = await pool.execute(
      `SELECT COUNT(*) AS total FROM coupons ${whereClause}`,
      params,
    )
    const total = Number(countRows[0].total || 0)
    const [rows] = await pool.execute(
      `SELECT id, batch_id, status, duration_seconds, redeem_by,
              redeemed_at, created_at, code_encrypted
       FROM coupons
       ${whereClause}
       ORDER BY id ASC
       LIMIT ? OFFSET ?`,
      [...params, pagination.limit, pagination.offset],
    )
    const coupons = rows.map((row) => ({
      id: row.id,
      batchId: row.batch_id,
      status: row.status,
      // Only a coupon that can still be redeemed exposes its code, so the
      // card can draw a QR code. Used and revoked coupons never do.
      code: row.status === "unused" ? decryptCouponCode(row.code_encrypted) : null,
      durationSeconds: row.duration_seconds,
      redeemBy: toIsoDate(row.redeem_by),
      redeemedAt: toIsoDate(row.redeemed_at),
      createdAt: toIsoDate(row.created_at),
    }))
    return res.status(200).json({
      success: true,
      coupons,
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total,
        totalPages: Math.ceil(total / pagination.limit) || 1,
      },
    })
  } catch (error) {
    console.error("Listing batch coupons failed:", error.message)
    return res.status(500).json({
      success: false,
      message: "Unable to list coupons for this batch.",
    })
  }
}

async function revokeCoupon(req, res) {
  const couponId = parsePositiveInteger(req.params.couponId)
  if (!couponId) {
    return res.status(400).json({
      success: false,
      message: "A valid coupon ID is required.",
    })
  }
  try {
    const [updated] = await pool.execute(
      "UPDATE coupons SET status = 'revoked' WHERE id = ? AND status = 'unused'",
      [couponId],
    )
    if (updated.affectedRows === 1) {
      return res.status(200).json({
        success: true,
        message: "Coupon revoked successfully.",
        coupon: { id: couponId, status: "revoked" },
      })
    }
    const [rows] = await pool.execute(
      "SELECT id, status FROM coupons WHERE id = ? LIMIT 1",
      [couponId],
    )
    if (rows.length !== 1) {
      return res.status(404).json({
        success: false,
        message: "Coupon not found.",
      })
    }
    return res.status(409).json({
      success: false,
      message: `Coupon cannot be revoked because it is ${rows[0].status}.`,
      status: rows[0].status,
    })
  } catch (error) {
    console.error("Revoking coupon failed:", error.message)
    return res.status(500).json({
      success: false,
      message: "Unable to revoke coupon.",
    })
  }
}

async function exportBatchCoupons(req, res) {
  const batchId = parsePositiveInteger(req.params.batchId)
  if (!batchId) {
    return res.status(400).json({
      success: false,
      message: "A valid batch ID is required.",
    })
  }
  const statusFilter = req.query.status
  const statuses = ["unused", "redeemed", "expired", "revoked"]
  if (statusFilter && !statuses.includes(statusFilter)) {
    return res.status(400).json({
      success: false,
      message: "status must be one of: unused, redeemed, expired, revoked.",
    })
  }
  try {
    const [batchRows] = await pool.execute(
      "SELECT id FROM coupon_batches WHERE id = ? LIMIT 1",
      [batchId],
    )
    if (batchRows.length !== 1) {
      return res.status(404).json({
        success: false,
        message: "Coupon batch not found.",
      })
    }

    const params = [batchId]
    let whereClause = "WHERE batch_id = ?"
    if (statusFilter) {
      whereClause += " AND status = ?"
      params.push(statusFilter)
    }
    const [rows] = await pool.execute(
      `SELECT id, status, duration_seconds, redeem_by, redeemed_at, created_at
       FROM coupons ${whereClause}
       ORDER BY id ASC`,
      params,
    )
    const escapeCsv = (value) => {
      if (value === null || value === undefined) return ""
      let text = String(value)
      if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
      if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`
      return text
    }
    const lines = [
      "Coupon ID,Status,Duration Seconds,Redeem By,Redeemed At,Created At",
    ]
    for (const row of rows) {
      lines.push([
        escapeCsv(row.id),
        escapeCsv(row.status),
        escapeCsv(row.duration_seconds),
        escapeCsv(toIsoDate(row.redeem_by)),
        escapeCsv(toIsoDate(row.redeemed_at)),
        escapeCsv(toIsoDate(row.created_at)),
      ].join(","))
    }
    const filename =
      `coupon-batch-${batchId}` +
      (statusFilter ? `-${statusFilter}` : "") +
      ".csv"
    res.setHeader("Content-Type", "text/csv; charset=utf-8")
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}"`,
    )
    return res.status(200).send(lines.join("\n") + "\n")
  } catch (error) {
    console.error("Exporting batch coupons failed:", error.message)
    return res.status(500).json({
      success: false,
      message: "Unable to export coupons.",
    })
  }
}

async function updateCouponBatch(req, res) {
  const batchId = parsePositiveInteger(req.params.batchId)
  if (!batchId) {
    return res.status(400).json({
      success: false,
      message: "A valid batch ID is required.",
    })
  }
  const body = req.body || {}
  const hasName = body.batchName !== undefined
  const hasExpiry = body.redeemBy !== undefined
  const hasDuration = body.durationSeconds !== undefined
  if (!hasName && !hasExpiry && !hasDuration) {
    return res.status(400).json({
      success: false,
      message: "Provide a batch name, duration or expiration date to update.",
    })
  }
  const duration = hasDuration
    ? parseDurationSeconds(body.durationSeconds)
    : { value: null }
  if (duration.error) {
    return res.status(400).json({ success: false, message: duration.error })
  }
  if (
    hasName &&
    (typeof body.batchName !== "string" ||
      !body.batchName.trim() ||
      body.batchName.trim().length > 100)
  ) {
    return res.status(400).json({
      success: false,
      message: "A batch name of up to 100 characters is required.",
    })
  }
  const redeemBy = hasExpiry ? parseRedeemBy(body.redeemBy) : { value: null }
  if (redeemBy.error) {
    return res.status(400).json({ success: false, message: redeemBy.error })
  }

  let connection
  try {
    connection = await pool.getConnection()
    await connection.beginTransaction()
    const [rows] = await connection.execute(
      "SELECT id FROM coupon_batches WHERE id = ? FOR UPDATE",
      [batchId],
    )
    if (rows.length !== 1) {
      await connection.rollback()
      return res.status(404).json({
        success: false,
        message: "Coupon batch not found.",
      })
    }
    if (hasName) {
      await connection.execute(
        "UPDATE coupon_batches SET batch_name = ? WHERE id = ?",
        [body.batchName.trim(), batchId],
      )
    }
    if (hasDuration) {
      await connection.execute(
        "UPDATE coupon_batches SET duration_seconds = ? WHERE id = ?",
        [duration.value, batchId],
      )
      await connection.execute(
        "UPDATE coupons SET duration_seconds = ? WHERE batch_id = ? AND status = 'unused'",
        [duration.value, batchId],
      )
    }
    if (hasExpiry) {
      await connection.execute(
        "UPDATE coupon_batches SET redeem_by = ? WHERE id = ?",
        [redeemBy.value, batchId],
      )
      await connection.execute(
        "UPDATE coupons SET redeem_by = ? WHERE batch_id = ? AND status = 'unused'",
        [redeemBy.value, batchId],
      )
    }
    await connection.commit()
    return res.status(200).json({
      success: true,
      message: "Coupon batch updated successfully.",
    })
  } catch (error) {
    if (connection) await connection.rollback()
    console.error("Updating coupon batch failed:", error.message)
    return res.status(500).json({
      success: false,
      message: "Unable to update coupon batch.",
    })
  } finally {
    if (connection) connection.release()
  }
}

async function deleteCouponBatch(req, res) {
  const batchId = parsePositiveInteger(req.params.batchId)
  if (!batchId) {
    return res.status(400).json({
      success: false,
      message: "A valid batch ID is required.",
    })
  }
  let connection
  try {
    connection = await pool.getConnection()
    await connection.beginTransaction()
    const [rows] = await connection.execute(
      "SELECT id FROM coupon_batches WHERE id = ? FOR UPDATE",
      [batchId],
    )
    if (rows.length !== 1) {
      await connection.rollback()
      return res.status(404).json({
        success: false,
        message: "Coupon batch not found.",
      })
    }
    const [redeemed] = await connection.execute(
      "SELECT COUNT(*) AS total FROM coupons WHERE batch_id = ? AND status = 'redeemed'",
      [batchId],
    )
    if (Number(redeemed[0].total) > 0) {
      await connection.rollback()
      return res.status(409).json({
        success: false,
        message:
          "This batch has redeemed coupons and cannot be deleted. Revoke the unused coupons instead.",
      })
    }
    await connection.execute("DELETE FROM coupons WHERE batch_id = ?", [batchId])
    await connection.execute("DELETE FROM coupon_batches WHERE id = ?", [batchId])
    await connection.commit()
    return res.status(200).json({
      success: true,
      message: "Coupon batch deleted successfully.",
    })
  } catch (error) {
    if (connection) await connection.rollback()
    console.error("Deleting coupon batch failed:", error.message)
    return res.status(500).json({
      success: false,
      message: "Unable to delete coupon batch.",
    })
  } finally {
    if (connection) connection.release()
  }
}

// Edits one coupon that has not been redeemed. Only the duration and the
// redeem-by date can change. Giving an expired coupon a future redeem-by date
// makes it usable again.
async function updateCoupon(req, res) {
  const couponId = parsePositiveInteger(req.params.couponId)
  if (!couponId) {
    return res.status(400).json({
      success: false,
      message: "A valid coupon ID is required.",
    })
  }
  const body = req.body || {}
  const hasDuration = body.durationSeconds !== undefined
  const hasExpiry = body.redeemBy !== undefined
  if (!hasDuration && !hasExpiry) {
    return res.status(400).json({
      success: false,
      message: "Provide a duration or expiration date to update.",
    })
  }
  const duration = hasDuration
    ? parseDurationSeconds(body.durationSeconds)
    : { value: null }
  if (duration.error) {
    return res.status(400).json({ success: false, message: duration.error })
  }
  const redeemBy = hasExpiry ? parseRedeemBy(body.redeemBy) : { value: null }
  if (redeemBy.error) {
    return res.status(400).json({ success: false, message: redeemBy.error })
  }

  let connection
  try {
    connection = await pool.getConnection()
    await connection.beginTransaction()
    const [rows] = await connection.execute(
      "SELECT id, status FROM coupons WHERE id = ? FOR UPDATE",
      [couponId],
    )
    if (rows.length !== 1) {
      await connection.rollback()
      return res.status(404).json({
        success: false,
        message: "Coupon not found.",
      })
    }
    const { status } = rows[0]
    if (status !== "unused" && status !== "expired") {
      await connection.rollback()
      return res.status(409).json({
        success: false,
        message: `Coupon cannot be edited because it is ${status}.`,
        status,
      })
    }
    if (hasDuration) {
      await connection.execute(
        "UPDATE coupons SET duration_seconds = ? WHERE id = ?",
        [duration.value, couponId],
      )
    }
    if (hasExpiry) {
      await connection.execute(
        "UPDATE coupons SET redeem_by = ? WHERE id = ?",
        [redeemBy.value, couponId],
      )
    }
    // An expired coupon is only worth editing to bring it back. A new date in
    // the future, or no date at all, makes it unused again.
    if (status === "expired" && hasExpiry) {
      await connection.execute(
        "UPDATE coupons SET status = 'unused' WHERE id = ? AND status = 'expired'",
        [couponId],
      )
    }
    await connection.commit()
    return res.status(200).json({
      success: true,
      message: "Coupon updated successfully.",
    })
  } catch (error) {
    if (connection) await connection.rollback()
    console.error("Updating coupon failed:", error.message)
    return res.status(500).json({
      success: false,
      message: "Unable to update coupon.",
    })
  } finally {
    if (connection) connection.release()
  }
}

// Deletes one coupon. A redeemed coupon is kept because a Wi-Fi session
// points to it; revoke or delete the unused ones instead.
async function deleteCoupon(req, res) {
  const couponId = parsePositiveInteger(req.params.couponId)
  if (!couponId) {
    return res.status(400).json({
      success: false,
      message: "A valid coupon ID is required.",
    })
  }
  let connection
  try {
    connection = await pool.getConnection()
    await connection.beginTransaction()
    const [rows] = await connection.execute(
      "SELECT id, batch_id, status FROM coupons WHERE id = ? FOR UPDATE",
      [couponId],
    )
    if (rows.length !== 1) {
      await connection.rollback()
      return res.status(404).json({
        success: false,
        message: "Coupon not found.",
      })
    }
    if (rows[0].status === "redeemed") {
      await connection.rollback()
      return res.status(409).json({
        success: false,
        message: "A redeemed coupon cannot be deleted.",
        status: "redeemed",
      })
    }
    await connection.execute("DELETE FROM coupons WHERE id = ?", [couponId])
    await connection.execute(
      "UPDATE coupon_batches SET quantity = GREATEST(quantity - 1, 0) WHERE id = ?",
      [rows[0].batch_id],
    )
    await connection.commit()
    return res.status(200).json({
      success: true,
      message: "Coupon deleted successfully.",
    })
  } catch (error) {
    if (connection) await connection.rollback()
    console.error("Deleting coupon failed:", error.message)
    return res.status(500).json({
      success: false,
      message: "Unable to delete coupon.",
    })
  } finally {
    if (connection) connection.release()
  }
}

module.exports = {
  generateCouponBatch,
  redeemCoupon,
  listCouponBatches,
  getCouponBatch,
  listBatchCoupons,
  revokeCoupon,
  exportBatchCoupons,
  updateCouponBatch,
  deleteCouponBatch,
  updateCoupon,
  deleteCoupon,
}
