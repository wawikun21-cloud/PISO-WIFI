const fs = require("fs")
const os = require("os")
const path = require("path")
const {
  runMigrations,
  isMigrationRunEnabled,
  splitStatements,
} = require("../src/services/migrationService")
const { pool } = require("./helpers/db")

const TABLE = "migration_probe"
let directory

async function cleanup() {
  await pool.query(`DROP TABLE IF EXISTS ${TABLE}`)
  await pool.query("DROP TABLE IF EXISTS schema_migrations")
}

function writeSql(name, sql) {
  fs.writeFileSync(path.join(directory, name), sql)
}

beforeEach(async () => {
  directory = fs.mkdtempSync(path.join(os.tmpdir(), "migrations-"))
  await cleanup()
})

afterAll(async () => {
  await cleanup()
  await pool.end()
})

describe("isMigrationRunEnabled", () => {
  it.each([
    ["true", true],
    ["TRUE", true],
    [" true ", true],
    ["false", false],
    ["1", false],
    ["yes", false],
    ["", false],
  ])("%p -> %p", (value, expected) => {
    expect(isMigrationRunEnabled(value)).toBe(expected)
  })

  it("defaults to disabled when the environment variable is unset", () => {
    const original = process.env.MIGRATION_RUN
    delete process.env.MIGRATION_RUN

    try {
      expect(isMigrationRunEnabled()).toBe(false)
    } finally {
      if (original === undefined) {
        delete process.env.MIGRATION_RUN
      } else {
        process.env.MIGRATION_RUN = original
      }
    }
  })
})

describe("splitStatements", () => {
  it("splits on semicolon at end of line and drops empties", () => {
    expect(splitStatements("SELECT 1;\n\nSELECT 2;\n")).toEqual([
      "SELECT 1",
      "SELECT 2",
    ])
  })
})

describe("runMigrations", () => {
  it("applies files in order, once, and records them", async () => {
    writeSql("002_add.sql", `ALTER TABLE ${TABLE} ADD COLUMN note VARCHAR(10);\n`)
    writeSql("001_create.sql", `CREATE TABLE ${TABLE} (id INT PRIMARY KEY);\n`)
    writeSql("readme.txt", "ignored")
    const log = []

    const first = await runMigrations({ directory, log: (m) => log.push(m) })
    expect(first).toEqual(["001_create.sql", "002_add.sql"])
    expect(log).toEqual(["Applied 001_create.sql", "Applied 002_add.sql"])

    // 002 would fail if it ran a second time (duplicate column).
    const second = await runMigrations({ directory })
    expect(second).toEqual([])

    const [rows] = await pool.query(
      "SELECT filename FROM schema_migrations ORDER BY filename",
    )
    expect(rows.map((r) => r.filename)).toEqual([
      "001_create.sql",
      "002_add.sql",
    ])
  })

  it("applies only the new file on a later run", async () => {
    writeSql("001_create.sql", `CREATE TABLE ${TABLE} (id INT PRIMARY KEY);\n`)
    await runMigrations({ directory })
    writeSql("002_add.sql", `ALTER TABLE ${TABLE} ADD COLUMN note VARCHAR(10);\n`)
    expect(await runMigrations({ directory })).toEqual(["002_add.sql"])
  })

  it("rejects, and does not record, a failing file", async () => {
    writeSql("001_bad.sql", "CREATE TABLE ;\n")
    await expect(runMigrations({ directory })).rejects.toThrow()
    const [rows] = await pool.query("SELECT filename FROM schema_migrations")
    expect(rows).toEqual([])
  })

  it("stops at the failing file and keeps earlier ones recorded", async () => {
    writeSql("001_ok.sql", `CREATE TABLE ${TABLE} (id INT PRIMARY KEY);\n`)
    writeSql("002_bad.sql", "NOT SQL;\n")
    writeSql("003_never.sql", `ALTER TABLE ${TABLE} ADD COLUMN x INT;\n`)
    await expect(runMigrations({ directory })).rejects.toThrow()
    const [rows] = await pool.query("SELECT filename FROM schema_migrations")
    expect(rows.map((r) => r.filename)).toEqual(["001_ok.sql"])
  })

  it("releases the lock after a failure so the next run can proceed", async () => {
    writeSql("001_bad.sql", "NOT SQL;\n")
    await expect(runMigrations({ directory })).rejects.toThrow()
    writeSql("001_bad.sql", `CREATE TABLE ${TABLE} (id INT PRIMARY KEY);\n`)
    expect(await runMigrations({ directory })).toEqual(["001_bad.sql"])
  })

  it("runs the project's real sql files on a clean schema_migrations", async () => {
    const applied = await runMigrations({})
    expect(applied.length).toBeGreaterThanOrEqual(3)
    expect(applied).toContain("003_create_appearance_tables.sql")
    expect(await runMigrations({})).toEqual([])
  })
})
