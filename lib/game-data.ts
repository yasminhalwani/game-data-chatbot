export type Dimension = "none" | "country" | "platform"

export type RawRow = {
  date: string
  dateIso: string
  country: string
  platform: string
  impressions: number
  clicks: number
  plays: number
  dau: number
  ccu: number // concurrent users (peak)
  revenue: number
  avgSessionLength: number
  ctr?: number // computed as (clicks/impressions)*100, present in flattened gameData
}

export type DailyMetric = RawRow // legacy alias for chart compat

export type AggregatedRow = {
  date: string
  dateIso: string
  [key: string]: string | number
}

const START_DATE = new Date(2026, 0, 1)
const END_DATE = new Date(2026, 1, 22)
const DAYS_COUNT = 53
const COUNTRIES = ["US", "UK", "DE", "FR"]
const PLATFORMS = ["ios", "android", "web"]

function seededRandom(seed: number) {
  const x = Math.sin(seed) * 10000
  return x - Math.floor(x)
}

function generateRawData(): RawRow[] {
  const rows: RawRow[] = []
  const countryShare = { US: 0.45, UK: 0.22, DE: 0.18, FR: 0.15 }
  const platformShare = { ios: 0.42, android: 0.38, web: 0.2 }

  for (let i = 0; i < DAYS_COUNT; i++) {
    const date = new Date(START_DATE)
    date.setDate(date.getDate() + i)
    const dayOfWeek = date.getDay()
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
    const dateIso = date.toISOString().slice(0, 10)
    const dateLabel = date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "2-digit",
    })

    const baseImpressions = 180000
    const baseCtr = 0.028
    const trend = 1 + i * 0.0006

    for (const country of COUNTRIES) {
      for (const platform of PLATFORMS) {
        const cShare = countryShare[country as keyof typeof countryShare]
        const pShare = platformShare[platform as keyof typeof platformShare]
        const noise = 0.88 + seededRandom(i * 7 + country.length * 11 + platform.length * 13) * 0.24
        const weekendBoost = isWeekend ? 1.12 : 1
        const impressions = Math.round(
          baseImpressions * cShare * pShare * trend * weekendBoost * noise
        )
        const ctrNoise = 0.9 + seededRandom(i * 19) * 0.2
        const ctr = baseCtr * (platform === "web" ? 1.15 : 1) * ctrNoise
        const clicks = Math.round(impressions * ctr)
        const playRate = 0.62 + seededRandom(i * 23) * 0.12
        const plays = Math.round(clicks * playRate)

        const baseDau = 38000 * cShare * pShare
        const dauNoise = 0.92 + seededRandom(i * 31) * 0.16
        const dau = Math.round(baseDau * trend * weekendBoost * dauNoise)

        const arpu = 0.12 + (platform === "ios" ? 0.04 : platform === "android" ? 0.02 : 0)
        const revenue = Math.round(dau * arpu * (0.9 + seededRandom(i * 37) * 0.2) * 100) / 100

        const ccuShare = 0.08 + seededRandom(i * 43 + country.length + platform.length) * 0.06
        const ccu = Math.round(dau * ccuShare)

        const sessionNoise = 0.92 + seededRandom(i * 41) * 0.16
        const avgSessionLength =
          Math.round((18 + (isWeekend ? 4 : 0)) * sessionNoise * 10) / 10

        rows.push({
          date: dateLabel,
          dateIso,
          country,
          platform,
          impressions,
          clicks,
          plays,
          dau,
          ccu,
          revenue,
          avgSessionLength: Math.min(45, Math.max(8, avgSessionLength)),
        })
      }
    }
  }
  return rows
}

/** Load data from CSV-generated JSON, or fallback to generated data */
function loadRawData(): RawRow[] {
  try {
    const gen = require("./game-data.gen.json") as {
      datasets: Record<string, RawRow[]>
      default: string
    }
    const key = process.env.NEXT_PUBLIC_DATA_SET || process.env.DATA_SET || gen.default
    const data = gen.datasets?.[key] ?? gen.datasets?.[gen.default]
    if (Array.isArray(data) && data.length > 0) return data
  } catch {
    // gen file missing or invalid
  }
  return generateRawData()
}

export const rawData = loadRawData()

export function filterByDateRange(
  data: RawRow[],
  startIso: string,
  endIso: string
): RawRow[] {
  return data.filter((d) => d.dateIso >= startIso && d.dateIso <= endIso)
}

export function aggregateByDimension(
  data: RawRow[],
  dimension: Dimension,
  metrics: (keyof RawRow)[]
): AggregatedRow[] {
  const keyFields = dimension === "none" ? ["dateIso"] : dimension === "country" ? ["dateIso", "country"] : ["dateIso", "platform"]
  const dateLabels = new Map<string, string>()
  data.forEach((d) => dateLabels.set(d.dateIso, d.date))

  const map = new Map<string, Record<string, number>>()
  for (const row of data) {
    const key = keyFields.map((f) => row[f as keyof RawRow]).join("|")
    if (!map.has(key)) {
      const dateIso = row.dateIso
      const base: Record<string, string | number> = {
        date: dateLabels.get(dateIso) ?? dateIso,
        dateIso,
      }
      if (dimension === "country") base.country = row.country
      if (dimension === "platform") base.platform = row.platform
      map.set(key, { ...base } as Record<string, number>)
    }
    const acc = map.get(key)!
    for (const m of metrics) {
      if (m === "date" || m === "dateIso" || m === "country" || m === "platform") continue
      const val = row[m as keyof RawRow] as number
      if (typeof val === "number") acc[m] = (acc[m] ?? 0) + val
    }
  }

  const result = Array.from(map.values()) as AggregatedRow[]
  result.sort((a, b) => (a.dateIso as string).localeCompare(b.dateIso as string))
  return result
}

const NUMERIC_METRICS = ["impressions", "clicks", "plays", "dau", "ccu", "revenue", "avgSessionLength"] as const

export function aggregateForChart(
  data: RawRow[],
  dimension: Dimension,
  metric: keyof RawRow | "ctr" | "arpu"
): AggregatedRow[] {
  if (metric === "ctr") return aggregateWithCtr(data, dimension)
  if (metric === "arpu") return aggregateWithArpu(data, dimension)
  if (metric === "avgSessionLength") return aggregateWithWeightedAvgSessionLength(data, dimension)
  if (NUMERIC_METRICS.includes(metric as (typeof NUMERIC_METRICS)[number])) {
    return aggregateByDimension(data, dimension, [metric as (typeof NUMERIC_METRICS)[number]])
  }
  return aggregateByDimension(data, dimension, [metric])
}

/** Pivot aggregated rows for Recharts: { date, value } or { date, US: n, UK: n, ... } */
export function pivotForChart(
  rows: AggregatedRow[],
  dimension: Dimension,
  metric: string
): Record<string, string | number>[] {
  if (dimension === "none") {
    return rows.map((r) => ({
      date: r.date as string,
      dateIso: r.dateIso as string,
      value: (r[metric] as number) ?? 0,
    }))
  }
  const dimKey = dimension === "country" ? "country" : "platform"
  const byDate = new Map<string, Record<string, string | number>>()
  const dateOrder: string[] = []
  for (const r of rows) {
    const dateIso = r.dateIso as string
    const date = r.date as string
    if (!byDate.has(dateIso)) {
      dateOrder.push(dateIso)
      byDate.set(dateIso, { date, dateIso })
    }
    const row = byDate.get(dateIso)!
    const dimVal = r[dimKey] as string
    row[dimVal] = (r[metric] as number) ?? 0
  }
  return dateOrder.map((d) => byDate.get(d)!).filter((x): x is Record<string, string | number> => !!x && "date" in x)
}

function aggregateWithCtr(data: RawRow[], dimension: Dimension): AggregatedRow[] {
  const agg = aggregateByDimension(data, dimension, ["impressions", "clicks"])
  return agg.map((r) => ({
    ...r,
    ctr: (r.impressions as number) > 0
      ? Math.round(((r.clicks as number) / (r.impressions as number)) * 10000) / 100
      : 0,
  }))
}

function aggregateWithArpu(data: RawRow[], dimension: Dimension): AggregatedRow[] {
  const agg = aggregateByDimension(data, dimension, ["revenue", "dau"])
  return agg.map((r) => ({
    ...r,
    arpu: (r.dau as number) > 0
      ? Math.round(((r.revenue as number) / (r.dau as number)) * 100) / 100
      : 0,
  }))
}

function aggregateWithWeightedAvgSessionLength(data: RawRow[], dimension: Dimension): AggregatedRow[] {
  const keyFields = dimension === "none" ? ["dateIso"] : dimension === "country" ? ["dateIso", "country"] : ["dateIso", "platform"]
  const dateLabels = new Map<string, string>()
  data.forEach((d) => dateLabels.set(d.dateIso, d.date))

  const map = new Map<string, Record<string, string | number>>()
  for (const row of data) {
    const key = keyFields.map((f) => row[f as keyof RawRow]).join("|")
    if (!map.has(key)) {
      const base: Record<string, string | number> = {
        date: dateLabels.get(row.dateIso) ?? row.dateIso,
        dateIso: row.dateIso,
        _dauSum: 0,
        _weightedSum: 0,
      }
      if (dimension === "country") base.country = row.country
      if (dimension === "platform") base.platform = row.platform
      map.set(key, base)
    }
    const acc = map.get(key)!
    ;(acc._dauSum as number) += row.dau
    ;(acc._weightedSum as number) += row.avgSessionLength * row.dau
  }
  const result: AggregatedRow[] = Array.from(map.values()).map((r) => {
    const dau = r._dauSum as number
    const weighted = r._weightedSum as number
    const avgSessionLength = dau > 0 ? Math.round((weighted / dau) * 10) / 10 : 0
    const row: AggregatedRow = {
      date: r.date as string,
      dateIso: r.dateIso as string,
      avgSessionLength,
    }
    if (r.country != null) row.country = r.country as string
    if (r.platform != null) row.platform = r.platform as string
    return row
  })
  result.sort((a, b) => (a.dateIso as string).localeCompare(b.dateIso as string))
  return result
}

export function getDefaultDateRange(): { startIso: string; endIso: string } {
  const end = new Date(END_DATE)
  const start = new Date(end)
  start.setDate(start.getDate() - 29)
  return {
    startIso: start.toISOString().slice(0, 10),
    endIso: end.toISOString().slice(0, 10),
  }
}

export function getSessionLengthsForRange(
  data: RawRow[],
  dimension: Dimension = "none"
): number[] {
  return getSessionLengthsByDimension(data, dimension).all
}

/** Returns session lengths broken out by dimension for histogram legend/series */
export function getSessionLengthsByDimension(
  data: RawRow[],
  dimension: Dimension
): { all: number[]; byDim: Record<string, number[]>; dimKeys: string[] } {
  const byKey = new Map<string, { dau: number; avg: number; dimVal?: string }>()
  for (const row of data) {
    const dimVal = dimension === "country" ? row.country : dimension === "platform" ? row.platform : undefined
    const key = dimension === "none" ? row.dateIso : dimension === "country" ? `${row.dateIso}|${row.country}` : `${row.dateIso}|${row.platform}`
    if (!byKey.has(key)) byKey.set(key, { dau: 0, avg: 0, dimVal })
    const acc = byKey.get(key)!
    acc.dau += row.dau
    acc.avg += row.avgSessionLength * row.dau
    if (dimVal != null) acc.dimVal = dimVal
  }
  const byDim: Record<string, number[]> = {}
  const all: number[] = []
  for (const [, { dau, avg, dimVal }] of byKey) {
    const mean = dau > 0 ? avg / dau : 20
    const sessionsCount = Math.min(2500, Math.max(500, Math.round(dau * 0.08)))
    const std = Math.max(4, mean * 0.35)
    for (let i = 0; i < sessionsCount; i++) {
      const u = seededRandom(mean + i * 19)
      const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * seededRandom(i * 23))
      const len = Math.round(Math.max(1, Math.min(120, mean + std * z)) * 10) / 10
      all.push(len)
      if (dimension !== "none" && dimVal != null) {
        if (!byDim[dimVal]) byDim[dimVal] = []
        byDim[dimVal].push(len)
      }
    }
  }
  const dimKeys = [...new Set(Object.keys(byDim))].sort()
  return { all, byDim, dimKeys }
}

// Legacy: flattened daily totals for chat/API (aggregate over country/platform)
function buildGameData(): RawRow[] {
  const byDate = new Map<string, Partial<RawRow>>()
  for (const r of rawData) {
    if (!byDate.has(r.dateIso)) {
      byDate.set(r.dateIso, {
        date: r.date,
        dateIso: r.dateIso,
        country: "ALL",
        platform: "ALL",
        impressions: 0,
        clicks: 0,
        plays: 0,
        dau: 0,
        ccu: 0,
        revenue: 0,
        avgSessionLength: 0,
      })
    }
    const acc = byDate.get(r.dateIso)!
    acc.impressions = (acc.impressions ?? 0) + r.impressions
    acc.clicks = (acc.clicks ?? 0) + r.clicks
    acc.plays = (acc.plays ?? 0) + r.plays
    acc.dau = (acc.dau ?? 0) + r.dau
    acc.ccu = (acc.ccu ?? 0) + r.ccu
    acc.revenue = (acc.revenue ?? 0) + r.revenue
    ;(acc as { _avgSum: number })._avgSum = ((acc as { _avgSum?: number })._avgSum ?? 0) + r.avgSessionLength * r.dau
  }
  return Array.from(byDate.values()).map((r) => {
    const avgSum = (r as { _avgSum?: number })._avgSum ?? 0
    const dau = r.dau ?? 0
    const impressions = r.impressions ?? 0
    const clicks = r.clicks ?? 0
    const ctr = impressions > 0 ? Math.round((clicks / impressions) * 10000) / 100 : 0
    return {
      ...r,
      impressions,
      clicks,
      plays: r.plays ?? 0,
      dau,
      ccu: r.ccu ?? 0,
      revenue: r.revenue ?? 0,
      avgSessionLength: dau > 0 ? Math.round((avgSum / dau) * 10) / 10 : 0,
      ctr,
    } as RawRow
  }).sort((a, b) => a.dateIso.localeCompare(b.dateIso))
}
export const gameData = buildGameData()

export function filterDataByDateRange(
  data: RawRow[],
  startIso: string,
  endIso: string
): RawRow[] {
  return filterByDateRange(data, startIso, endIso)
}

const CSV_COLUMNS = [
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
] as const

function escapeCsvValue(val: string | number): string {
  const s = String(val)
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

/** Convert RawRow[] to CSV string for export. Includes CTR (computed). */
export function exportToCsv(data: RawRow[]): string {
  const headers = [...CSV_COLUMNS, "ctr"]
  const lines = [headers.join(",")]
  for (const row of data) {
    const ctr = row.impressions > 0 ? ((row.clicks / row.impressions) * 100).toFixed(2) : "0"
    const values = [
      escapeCsvValue(row.date),
      escapeCsvValue(row.dateIso),
      escapeCsvValue(row.country),
      escapeCsvValue(row.platform),
      escapeCsvValue(row.impressions),
      escapeCsvValue(row.clicks),
      escapeCsvValue(row.plays),
      escapeCsvValue(row.dau),
      escapeCsvValue(row.ccu),
      escapeCsvValue(row.revenue),
      escapeCsvValue(row.avgSessionLength),
      escapeCsvValue(ctr),
    ]
    lines.push(values.join(","))
  }
  return lines.join("\n")
}

export function getLatestMetrics(data: RawRow[] = gameData as RawRow[]) {
  const flat = aggregateByDimension(data, "none", ["dau", "revenue", "avgSessionLength"])
  const byDate = new Map<string, { dau: number; revenue: number; avgSessionLength: number }>()
  for (const r of data) {
    if (!byDate.has(r.dateIso)) byDate.set(r.dateIso, { dau: 0, revenue: 0, avgSessionLength: 0 })
    const a = byDate.get(r.dateIso)!
    a.dau += r.dau
    a.revenue += r.revenue
    a.avgSessionLength += r.avgSessionLength * r.dau
  }
  const daily = Array.from(byDate.entries())
    .map(([dateIso, a]) => ({
      dateIso,
      dau: a.dau,
      revenue: a.revenue,
      avgSessionLength: a.dau > 0 ? a.avgSessionLength / a.dau : 0,
    }))
    .sort((x, y) => x.dateIso.localeCompare(y.dateIso))
  if (daily.length < 2)
    return {
      dau: { value: daily[0]?.dau ?? 0, change: 0 },
      revenue: { value: daily[0]?.revenue ?? 0, change: 0 },
      avgSessionLength: { value: daily[0]?.avgSessionLength ?? 0, change: 0 },
    }
  const latest = daily[daily.length - 1]!
  const prev = daily[daily.length - 2]!
  return {
    dau: { value: latest.dau, change: ((latest.dau - prev.dau) / prev.dau) * 100 },
    revenue: { value: latest.revenue, change: ((latest.revenue - prev.revenue) / prev.revenue) * 100 },
    avgSessionLength: {
      value: latest.avgSessionLength,
      change: ((latest.avgSessionLength - prev.avgSessionLength) / prev.avgSessionLength) * 100,
    },
  }
}

export function getAverages(data: RawRow[] = gameData as RawRow[]) {
  const byDate = new Map<string, { dau: number; revenue: number; avgSessionLength: number }>()
  for (const r of data) {
    if (!byDate.has(r.dateIso)) byDate.set(r.dateIso, { dau: 0, revenue: 0, avgSessionLength: 0 })
    const a = byDate.get(r.dateIso)!
    a.dau += r.dau
    a.revenue += r.revenue
    a.avgSessionLength += r.avgSessionLength * r.dau
  }
  const vals = Array.from(byDate.values())
  const n = vals.length || 1
  const dau = vals.reduce((s, v) => s + v.dau, 0) / n
  const revenue = vals.reduce((s, v) => s + v.revenue, 0) / n
  const avgSessionLength =
    vals.reduce((s, v) => s + (v.dau > 0 ? v.avgSessionLength / v.dau : 0), 0) / n
  return {
    dau: Math.round(dau),
    revenue: Math.round(revenue * 100) / 100,
    avgSessionLength: Math.round(avgSessionLength * 10) / 10,
  }
}
