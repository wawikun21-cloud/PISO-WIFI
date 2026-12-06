const bcrypt = require("bcrypt")
const readline = require("readline")
const pool = require("../src/config/database")

const input = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
})

function question(prompt) {
  return new Promise((resolve) => input.question(prompt, resolve))
}

async function resetPassword() {
  const username = (await question("Admin username: ")).trim()
  const password = await question("New admin password: ")
  input.close()
  if (!username || password.length < 12) {
    throw new Error("Username is required and password must be at least 12 characters.")
  }
  const passwordHash = await bcrypt.hash(password, 12)
  const [result] = await pool.execute(
    "UPDATE admin_users SET password_hash = ? WHERE username = ?",
    [passwordHash, username],
  )
  if (result.affectedRows !== 1) {
    throw new Error("Administrator not found.")
  }
  process.stdout.write("Administrator password reset.\n")
  await pool.end()
}

resetPassword().catch(async (error) => {
  input.close()
  console.error("Unable to reset administrator:", error.message)
  await pool.end().catch(() => {})
  process.exit(1)
})
