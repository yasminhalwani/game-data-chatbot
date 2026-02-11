export type DailyMetric = {
  date: string
  dateIso: string
  dau: number
  revenue: number
  avgSessionLength: number
}

const START_DATE = new Date(2026, 0, 1) // 2026-01-01
const END_DATE = new Date(2026, 1, 22) // 2026-02-22
const DAYS_COUNT = 53 // Jan 1 through Feb 22 inclusive

// Seeded random for reproducible "realistic" variance
function seededRandom(seed: number) {
  const x = Math.sin(seed) * 10000
  return x - Math.floor(x)
}

// Generate game data from 2026-01-01 to 2026-02-22
function generateGameData(): DailyMetric[] {
  const data: DailyMetric[] = []
  const baseDau = 38500
  const baseArpu = 0.14
  const baseSessionMin = 16
  const baseSessionMax = 28

  for (let i = 0; i < DAYS_COUNT; i++) {
    const date = new Date(START_DATE)
    date.setDate(date.getDate() + i)

    const dayOfWeek = date.getDay()
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
    const isFriday = dayOfWeek === 5
    const month = date.getMonth()
    const dayOfMonth = date.getDate()
    const isHoliday =
      (month === 11 && dayOfMonth >= 20) || // late Dec
      (month === 0 && dayOfMonth <= 5) ||
      (month === 6 && dayOfMonth === 4)

    const weekendBoost = isWeekend ? 1.18 : 1
    const holidayBoost = isHoliday ? 1.12 : 1
    const trend = 1 + i * 0.0008
    const noise = 0.92 + seededRandom(i * 7) * 0.16
    const dau = Math.round(baseDau * weekendBoost * holidayBoost * trend * noise)

    const revenueNoise = 0.88 + seededRandom(i * 11) * 0.24
    const revenue =
      Math.round(dau * baseArpu * (isWeekend ? 1.08 : 1) * revenueNoise * 100) /
      100

    const sessionNoise = 0.9 + seededRandom(i * 13) * 0.2
    const sessionBoost = isWeekend ? 1.15 : isFriday ? 1.05 : 1
    const avgSessionLength =
      Math.round(
        (baseSessionMin +
          (baseSessionMax - baseSessionMin) * (0.5 + seededRandom(i * 17) * 0.5)) *
          sessionBoost *
          sessionNoise *
          10
      ) / 10

    const dateIso = date.toISOString().slice(0, 10)
    data.push({
      date: date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "2-digit" }),
      dateIso,
      dau,
      revenue,
      avgSessionLength: Math.min(45, Math.max(8, avgSessionLength)),
    })
  }
  return data
}

export const gameData = generateGameData()

export function filterDataByDateRange(
  data: DailyMetric[],
  startIso: string,
  endIso: string
): DailyMetric[] {
  return data.filter(
    (d) => d.dateIso >= startIso && d.dateIso <= endIso
  )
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

/** Simulated session lengths for the given daily metrics (for histogram). */
export function getSessionLengthsForRange(
  dailyData: DailyMetric[]
): number[] {
  const lengths: number[] = []
  for (const day of dailyData) {
    const sessionsCount = Math.min(2500, Math.max(500, Math.round(day.dau * 0.08)))
    const mean = day.avgSessionLength
    const std = Math.max(4, mean * 0.35)
    for (let i = 0; i < sessionsCount; i++) {
      const u = seededRandom(day.dateIso.length + i * 19)
      const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * seededRandom(i * 23))
      const value = mean + std * z
      lengths.push(Math.round(Math.max(1, Math.min(120, value)) * 10) / 10)
    }
  }
  return lengths
}

export function getLatestMetrics(data: DailyMetric[] = gameData) {
  if (data.length < 2) {
    const d = data[0]
    return d
      ? {
          dau: { value: d.dau, change: 0 },
          revenue: { value: d.revenue, change: 0 },
          avgSessionLength: { value: d.avgSessionLength, change: 0 },
        }
      : { dau: { value: 0, change: 0 }, revenue: { value: 0, change: 0 }, avgSessionLength: { value: 0, change: 0 } }
  }
  const latest = data[data.length - 1]
  const previous = data[data.length - 2]
  return {
    dau: {
      value: latest.dau,
      change: ((latest.dau - previous.dau) / previous.dau) * 100,
    },
    revenue: {
      value: latest.revenue,
      change: ((latest.revenue - previous.revenue) / previous.revenue) * 100,
    },
    avgSessionLength: {
      value: latest.avgSessionLength,
      change:
        ((latest.avgSessionLength - previous.avgSessionLength) /
          previous.avgSessionLength) *
        100,
    },
  }
}

export function getAverages(data: DailyMetric[] = gameData) {
  if (data.length === 0)
    return { dau: 0, revenue: 0, avgSessionLength: 0 }
  const total = data.reduce(
    (acc, d) => ({
      dau: acc.dau + d.dau,
      revenue: acc.revenue + d.revenue,
      avgSessionLength: acc.avgSessionLength + d.avgSessionLength,
    }),
    { dau: 0, revenue: 0, avgSessionLength: 0 }
  )
  return {
    dau: Math.round(total.dau / data.length),
    revenue: Math.round((total.revenue / data.length) * 100) / 100,
    avgSessionLength:
      Math.round((total.avgSessionLength / data.length) * 10) / 10,
  }
}
