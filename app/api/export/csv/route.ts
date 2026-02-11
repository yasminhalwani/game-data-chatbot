import { NextRequest, NextResponse } from "next/server"
import { rawData, filterByDateRange, exportToCsv } from "@/lib/game-data"

export function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const start = searchParams.get("start") ?? undefined
  const end = searchParams.get("end") ?? undefined

  let data = rawData
  if (start && end) {
    data = filterByDateRange(rawData, start, end)
  }

  const csv = exportToCsv(data)
  const filename = start && end
    ? `game-analytics-${start}-to-${end}.csv`
    : `game-analytics-full.csv`

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  })
}
