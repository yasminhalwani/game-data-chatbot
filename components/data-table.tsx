"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { type DailyMetric } from "@/lib/game-data"

type SortKey = keyof DailyMetric
type SortDir = "asc" | "desc"

export function DataTable({ data }: { data: DailyMetric[] }) {
  const [sortKey, setSortKey] = useState<SortKey>("date")
  const [sortDir, setSortDir] = useState<SortDir>("desc")

  const sorted = [...data].sort((a, b) => {
    const aVal = a[sortKey]
    const bVal = b[sortKey]
    if (typeof aVal === "number" && typeof bVal === "number") {
      return sortDir === "asc" ? aVal - bVal : bVal - aVal
    }
    return sortDir === "asc"
      ? String(aVal).localeCompare(String(bVal))
      : String(bVal).localeCompare(String(aVal))
  })

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc")
    } else {
      setSortKey(key)
      setSortDir("desc")
    }
  }

  const headers: { key: SortKey; label: string }[] = [
    { key: "date", label: "Date" },
    { key: "dau", label: "DAU" },
    { key: "revenue", label: "Revenue" },
    { key: "avgSessionLength", label: "Avg. Session" },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle>Raw Data</CardTitle>
        <CardDescription>
          Click column headers to sort
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {headers.map(({ key, label }) => (
                  <th
                    key={key}
                    className="cursor-pointer px-4 py-3 text-left font-medium text-muted-foreground hover:text-foreground transition-colors"
                    onClick={() => handleSort(key)}
                  >
                    <span className="flex items-center gap-1">
                      {label}
                      {sortKey === key && (
                        <span className="text-primary">
                          {sortDir === "asc" ? "\u2191" : "\u2193"}
                        </span>
                      )}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((row, i) => (
                <tr
                  key={i}
                  className="border-b border-border/50 transition-colors hover:bg-secondary/50"
                >
                  <td className="px-4 py-3 text-muted-foreground">
                    {row.date}
                  </td>
                  <td className="px-4 py-3 font-mono">
                    {row.dau.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-mono">
                    $
                    {row.revenue.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </td>
                  <td className="px-4 py-3 font-mono">
                    {row.avgSessionLength} min
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
