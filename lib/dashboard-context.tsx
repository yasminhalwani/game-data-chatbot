"use client"

import { createContext, useContext, useMemo, useState } from "react"
import {
  rawData,
  getDefaultDateRange,
  filterByDateRange,
  getLatestMetrics,
  getAverages,
  getSessionLengthsForRange,
} from "@/lib/game-data"
import type { RawRow } from "@/lib/game-data"
import type { DateRange } from "@/components/date-range-selector"

type DashboardContextValue = {
  dateRange: DateRange
  setDateRange: (range: DateRange) => void
  filteredData: RawRow[]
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
    () => filterByDateRange(rawData, dateRange.startIso, dateRange.endIso),
    [dateRange.startIso, dateRange.endIso]
  )

  const sessionLengths = useMemo(
    () => getSessionLengthsForRange(filteredData, "none"),
    [filteredData]
  )

  const latest = useMemo(() => getLatestMetrics(filteredData), [filteredData])
  const averages = useMemo(() => getAverages(filteredData), [filteredData])

  const minIso = rawData[0]?.dateIso ?? ""
  const maxIso = rawData[rawData.length - 1]?.dateIso ?? ""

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
      filteredData: rawData,
      sessionLengths: getSessionLengthsForRange(rawData, "none"),
      latest: getLatestMetrics(),
      averages: getAverages(),
      minIso: rawData[0]?.dateIso ?? "",
      maxIso: rawData[rawData.length - 1]?.dateIso ?? "",
    }
  }
  return ctx
}
