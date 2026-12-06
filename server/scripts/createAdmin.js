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

async function createAdmin() {
  const username = (await question("Admin username: ")).trim()
  const password = await question("Admin password: ")
  input.close()

  if (!username || username.length > 50 || password.length < 12) {
    throw new Error("Username is required and password must be at least 12 characters.")
  }
  const passwordHash = await bcrypt.hash(password, 12)
  await pool.execute(
    "INSERT INTO admin_users (username, password_hash) VALUES (?, ?)",
    [username, passwordHash],
  )
  process.stdout.write("Administrator created.\n")
  await pool.end()
}

createAdmin().catch(async (error) => {
  input.close()
  console.error("Unable to create administrator:", error.message)
  await pool.end().catch(() => {})
  process.exit(1)
})
