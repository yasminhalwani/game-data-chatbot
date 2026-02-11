export type DailyMetric = {
  date: string
  dau: number
  revenue: number
  avgSessionLength: number
}

// Generate 30 days of sample game data
function generateGameData(): DailyMetric[] {
  const data: DailyMetric[] = []
  const baseDate = new Date(2026, 0, 12) // Jan 12, 2026

  for (let i = 0; i < 30; i++) {
    const date = new Date(baseDate)
    date.setDate(baseDate.getDate() + i)

    const isWeekend = date.getDay() === 0 || date.getDay() === 6
    const weekendBoost = isWeekend ? 1.25 : 1
    const trendMultiplier = 1 + i * 0.008
    const randomFactor = 0.9 + Math.random() * 0.2

    const dau = Math.round(
      42000 * weekendBoost * trendMultiplier * randomFactor
    )
    const revenue = Math.round(
      (dau * 0.12 + 1200 * randomFactor) * 100
    ) / 100
    const avgSessionLength = Math.round(
      (18 + (isWeekend ? 6 : 0) + Math.random() * 4) * 10
    ) / 10

    data.push({
      date: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      dau,
      revenue,
      avgSessionLength,
    })
  }
  return data
}

export const gameData = generateGameData()

export function getLatestMetrics() {
  const latest = gameData[gameData.length - 1]
  const previous = gameData[gameData.length - 2]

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

export function getAverages() {
  const total = gameData.reduce(
    (acc, d) => ({
      dau: acc.dau + d.dau,
      revenue: acc.revenue + d.revenue,
      avgSessionLength: acc.avgSessionLength + d.avgSessionLength,
    }),
    { dau: 0, revenue: 0, avgSessionLength: 0 }
  )

  return {
    dau: Math.round(total.dau / gameData.length),
    revenue: Math.round((total.revenue / gameData.length) * 100) / 100,
    avgSessionLength:
      Math.round((total.avgSessionLength / gameData.length) * 10) / 10,
  }
}
