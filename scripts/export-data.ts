/**
 * Exports generated game data to data/game-data.csv.
 * Run: npm run export-data
 */
import { writeFileSync, mkdirSync, existsSync } from "fs"
import { join } from "path"
import { exportToCsv } from "../lib/game-data"
import { rawData } from "../lib/game-data"

const DATA_DIR = join(process.cwd(), "data")
const CSV_PATH = join(DATA_DIR, "game-data.csv")

if (!existsSync(DATA_DIR)) {
  mkdirSync(DATA_DIR, { recursive: true })
}

const csv = exportToCsv(rawData)
writeFileSync(CSV_PATH, csv, "utf-8")
console.log(`Exported ${rawData.length} rows to ${CSV_PATH}`)
