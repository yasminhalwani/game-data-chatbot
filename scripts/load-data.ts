/**
 * Loads CSV files from data/ and generates lib/game-data.gen.json.
 * Add your own CSVs to data/ and run: npm run load-data
 *
 * CSV format: date, dateIso, country, platform, impressions, clicks, plays, dau, ccu, revenue, avgSessionLength
 * CTR column is optional (computed if missing).
 */
import { readFileSync, writeFileSync, readdirSync, existsSync } from "fs"
import { join } from "path"
import type { RawRow } from "../lib/game-data"

const DATA_DIR = join(process.cwd(), "data")
const OUTPUT_PATH = join(process.cwd(), "lib", "game-data.gen.json")
const REQUIRED_COLUMNS = [
  "date",
  "dateIso",
  "country",
  "platform",
  "impressions",
  "clicks",
  "plays",
  "dau",
  "ccu",
  "revenue",
  "avgSessionLength",
]

function parseCsv(content: string): Record<string, string>[] {
  const lines = content.split(/\r?\n/).filter((line) => line.trim())
  if (lines.length < 2) return []
  const headers = parseCsvLine(lines[0])
  const rows: Record<string, string>[] = []
  for (let i = 1; i < lines.length; i++) {
    const values = parseCsvLine(lines[i])
    const row: Record<string, string> = {}
    headers.forEach((h, idx) => {
      row[h.trim()] = values[idx]?.trim() ?? ""
    })
    rows.push(row)
  }
  return rows
}

function parseCsvLine(line: string): string[] {
  const result: string[] = []
  let current = ""
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (c === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if ((c === "," && !inQuotes) || c === "\n") {
      result.push(current)
      current = ""
    } else {
      current += c
    }
  }
  result.push(current)
  return result
}

function toRawRow(row: Record<string, string>): RawRow {
  const num = (key: string) => {
    const v = row[key]
    const n = parseFloat(v)
    return Number.isNaN(n) ? 0 : n
  }
  return {
    date: row.date ?? "",
    dateIso: row.dateIso ?? "",
    country: row.country ?? "ALL",
    platform: row.platform ?? "ALL",
    impressions: num("impressions"),
    clicks: num("clicks"),
    plays: num("plays"),
    dau: num("dau"),
    ccu: num("ccu"),
    revenue: num("revenue"),
    avgSessionLength: num("avgSessionLength"),
  }
}

function loadDataset(filename: string): { name: string; data: RawRow[] } {
  const path = join(DATA_DIR, filename)
  const content = readFileSync(path, "utf-8")
  const parsed = parseCsv(content)
  const data = parsed.map(toRawRow)
  return {
    name: filename.replace(/\.csv$/i, ""),
    data,
  }
}

function main() {
  if (!existsSync(DATA_DIR)) {
    console.error("data/ directory not found. Run 'npm run export-data' first to create game-data.csv")
    process.exit(1)
  }

  const files = readdirSync(DATA_DIR).filter((f) => f.toLowerCase().endsWith(".csv"))
  if (files.length === 0) {
    console.error("No CSV files in data/. Run 'npm run export-data' first.")
    process.exit(1)
  }

  const datasets: Record<string, RawRow[]> = {}
  for (const file of files) {
    try {
      const { name, data } = loadDataset(file)
      datasets[name] = data
      console.log(`Loaded ${data.length} rows from ${file} as "${name}"`)
    } catch (err) {
      console.error(`Failed to load ${file}:`, err)
    }
  }

  const defaultKey = files.includes("game-data.csv") ? "game-data" : Object.keys(datasets)[0]
  const output = {
    datasets,
    default: defaultKey,
  }
  writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 0), "utf-8")
  console.log(`Wrote ${OUTPUT_PATH} (default: ${defaultKey})`)
}

main()
