const { z } = require("zod")
const pool = require("../config/database")

const denominationSchema = z.object({
  valuePesos: z.number().positive().max(1000),
  durationSeconds: z.number().int().min(60).max(30 * 86400),
  isActive: z.boolean().optional(),
})

const updateDenominationSchema = z.object({
  durationSeconds: z.number().int().min(60).max(30 * 86400).optional(),
  isActive: z.boolean().optional(),
})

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

async function listCoinDenominations(req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT id, value_cents, value_pesos, duration_seconds, is_active, created_at, updated_at
       FROM coin_denominations
       ORDER BY value_cents ASC`
    )

    const denominations = rows.map((row) => ({
      id: row.id,
      valueCents: row.value_cents,
      valuePesos: Number(row.value_pesos),
      durationSeconds: row.duration_seconds,
      isActive: Boolean(row.is_active),
      createdAt: toIsoDate(row.created_at),
      updatedAt: toIsoDate(row.updated_at),
    }))

    return res.status(200).json({
      success: true,
      denominations,
    })
  } catch (error) {
    console.error("Listing coin denominations failed:", error.message)
    return res.status(500).json({
      success: false,
      message: "Unable to list coin denominations.",
    })
  }
}

async function createCoinDenomination(req, res) {
  const parsed = denominationSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid denomination data.",
    })
  }

  const { valuePesos, durationSeconds, isActive = true } = parsed.data
  const valueCents = Math.round(valuePesos * 100)

  let connection
  try {
    connection = await pool.getConnection()
    await connection.beginTransaction()

    const [existing] = await connection.execute(
      "SELECT id FROM coin_denominations WHERE value_cents = ?",
      [valueCents]
    )
    if (existing.length > 0) {
      await connection.rollback()
      return res.status(409).json({
        success: false,
        message: `Denomination for ₱${valuePesos} already exists.`,
      })
    }

    const [result] = await connection.execute(
      `INSERT INTO coin_denominations (value_cents, duration_seconds, is_active)
       VALUES (?, ?, ?)`,
      [valueCents, durationSeconds, isActive]
    )

    await connection.commit()

    return res.status(201).json({
      success: true,
      message: "Coin denomination created successfully.",
      denomination: {
        id: result.insertId,
        valueCents,
        valuePesos,
        durationSeconds,
        isActive,
      },
    })
  } catch (error) {
    if (connection) {
      await connection.rollback()
    }
    console.error("Creating coin denomination failed:", error.message)
    return res.status(500).json({
      success: false,
      message: "Unable to create coin denomination.",
    })
  } finally {
    if (connection) {
      connection.release()
    }
  }
}

async function updateCoinDenomination(req, res) {
  const denominationId = parseInt(req.params.id, 10)
  if (!Number.isSafeInteger(denominationId) || denominationId < 1) {
    return res.status(400).json({
      success: false,
      message: "A valid denomination ID is required.",
    })
  }

  const parsed = updateDenominationSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid update data.",
    })
  }

  const { durationSeconds, isActive } = parsed.data
  if (durationSeconds === undefined && isActive === undefined) {
    return res.status(400).json({
      success: false,
      message: "Provide durationSeconds or isActive to update.",
    })
  }

  let connection
  try {
    connection = await pool.getConnection()
    await connection.beginTransaction()

    const [rows] = await connection.execute(
      "SELECT id, value_cents, value_pesos, duration_seconds, is_active FROM coin_denominations WHERE id = ? FOR UPDATE",
      [denominationId]
    )
    if (rows.length !== 1) {
      await connection.rollback()
      return res.status(404).json({
        success: false,
        message: "Coin denomination not found.",
      })
    }

    const current = rows[0]
    const newDuration = durationSeconds ?? current.duration_seconds
    const newActive = isActive ?? Boolean(current.is_active)

    await connection.execute(
      `UPDATE coin_denominations
       SET duration_seconds = ?, is_active = ?
       WHERE id = ?`,
      [newDuration, newActive, denominationId]
    )

    await connection.commit()

    return res.status(200).json({
      success: true,
      message: "Coin denomination updated successfully.",
      denomination: {
        id: current.id,
        valueCents: current.value_cents,
        valuePesos: Number(current.value_pesos),
        durationSeconds: newDuration,
        isActive: newActive,
      },
    })
  } catch (error) {
    if (connection) {
      await connection.rollback()
    }
    console.error("Updating coin denomination failed:", error.message)
    return res.status(500).json({
      success: false,
      message: "Unable to update coin denomination.",
    })
  } finally {
    if (connection) {
      connection.release()
    }
  }
}

async function deleteCoinDenomination(req, res) {
  const denominationId = parseInt(req.params.id, 10)
  if (!Number.isSafeInteger(denominationId) || denominationId < 1) {
    return res.status(400).json({
      success: false,
      message: "A valid denomination ID is required.",
    })
  }

  let connection
  try {
    connection = await pool.getConnection()
    await connection.beginTransaction()

    const [rows] = await connection.execute(
      "SELECT id FROM coin_denominations WHERE id = ? FOR UPDATE",
      [denominationId]
    )
    if (rows.length !== 1) {
      await connection.rollback()
      return res.status(404).json({
        success: false,
        message: "Coin denomination not found.",
      })
    }

    await connection.execute("DELETE FROM coin_denominations WHERE id = ?", [
      denominationId,
    ])
    await connection.commit()

    return res.status(200).json({
      success: true,
      message: "Coin denomination deleted successfully.",
    })
  } catch (error) {
    if (connection) {
      await connection.rollback()
    }
    console.error("Deleting coin denomination failed:", error.message)
    return res.status(500).json({
      success: false,
      message: "Unable to delete coin denomination.",
    })
  } finally {
    if (connection) {
      connection.release()
    }
  }
}

// Helper: compute duration from coin breakdown using configured denominations
async function computeDurationFromCoins(coinBreakdown) {
  // coinBreakdown: array of { valuePesos, quantity }
  if (!coinBreakdown || coinBreakdown.length === 0) {
    return 0
  }

  const values = coinBreakdown.map((c) => Math.round(c.valuePesos * 100))
  const placeholders = values.map(() => "?").join(",")
  const [rows] = await pool.execute(
    `SELECT value_cents, duration_seconds FROM coin_denominations WHERE value_cents IN (${placeholders}) AND is_active = TRUE`,
    values
  )

  const durationMap = new Map()
  for (const row of rows) {
    durationMap.set(row.value_cents, row.duration_seconds)
  }

  let totalSeconds = 0
  for (const coin of coinBreakdown) {
    const cents = Math.round(coin.valuePesos * 100)
    const duration = durationMap.get(cents)
    if (duration) {
      totalSeconds += duration * (coin.quantity || 1)
    }
  }

  return totalSeconds
}

module.exports = {
  listCoinDenominations,
  createCoinDenomination,
  updateCoinDenomination,
  deleteCoinDenomination,
  computeDurationFromCoins,
}