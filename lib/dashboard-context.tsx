"use client"

import { createContext, useContext, useMemo, useState } from "react"
import {
  gameData,
  getDefaultDateRange,
  filterDataByDateRange,
  getLatestMetrics,
  getAverages,
  getSessionLengthsForRange,
} from "@/lib/game-data"
import type { DailyMetric } from "@/lib/game-data"
import type { DateRange } from "@/components/date-range-selector"

type DashboardContextValue = {
  dateRange: DateRange
  setDateRange: (range: DateRange) => void
  filteredData: DailyMetric[]
  sessionLengths: number[]
  latest: ReturnType<typeof getLatestMetrics>
  averages: ReturnType<typeof getAverages>
  minIso: string
  maxIso: string
}

const DashboardContext = createContext<DashboardContextValue | null>(null)

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const [dateRange, setDateRange] = useState<DateRange>(getDefaultDateRange())

  const filteredData = useMemo(
    () =>
      filterDataByDateRange(gameData, dateRange.startIso, dateRange.endIso),
    [dateRange.startIso, dateRange.endIso]
  )

  const sessionLengths = useMemo(
    () => getSessionLengthsForRange(filteredData),
    [filteredData]
  )

  const latest = useMemo(() => getLatestMetrics(filteredData), [filteredData])
  const averages = useMemo(() => getAverages(filteredData), [filteredData])

  const minIso = gameData[0]?.dateIso ?? ""
  const maxIso = gameData[gameData.length - 1]?.dateIso ?? ""

  const value = useMemo(
    () => ({
      dateRange,
      setDateRange,
      filteredData,
      sessionLengths,
      latest,
      averages,
      minIso,
      maxIso,
    }),
    [dateRange, filteredData, sessionLengths, latest, averages, minIso, maxIso]
  )

  return (
    <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>
  )
}

export function useDashboard() {
  const ctx = useContext(DashboardContext)
  if (!ctx) {
    return {
      dateRange: getDefaultDateRange(),
      setDateRange: () => {},
      filteredData: gameData,
      sessionLengths: getSessionLengthsForRange(gameData),
      latest: getLatestMetrics(),
      averages: getAverages(),
      minIso: gameData[0]?.dateIso ?? "",
      maxIso: gameData[gameData.length - 1]?.dateIso ?? "",
    }
  }
  return ctx
}
