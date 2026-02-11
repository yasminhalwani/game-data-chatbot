"use client"

import {
  Bar,
  BarChart,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Legend,
} from "recharts"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { DimensionSelector } from "@/components/dimension-selector"
import type { Dimension } from "@/lib/game-data"
import { getSessionLengthsByDimension } from "@/lib/game-data"
import type { RawRow } from "@/lib/game-data"

const BUCKET_SIZE = 5
const BUCKET_LABEL = (min: number) => `${min}-${min + BUCKET_SIZE}m`
const COLORS = ["#8b5cf6", "#3b82f6", "#10b981", "#f59e0b", "#ec4899"]

function buildHistogramData(sessionLengths: number[]): { bucket: string; min: number; count: number; [key: string]: string | number }[] {
  if (sessionLengths.length === 0) return []
  let minVal = sessionLengths[0]
  let maxVal = sessionLengths[0]
  for (let i = 1; i < sessionLengths.length; i++) {
    if (sessionLengths[i] < minVal) minVal = sessionLengths[i]
    if (sessionLengths[i] > maxVal) maxVal = sessionLengths[i]
  }
  const bucketMin = Math.floor(minVal / BUCKET_SIZE) * BUCKET_SIZE
  const bucketMax = Math.ceil(maxVal / BUCKET_SIZE) * BUCKET_SIZE
  const buckets: Record<number, number> = {}
  for (let b = bucketMin; b < bucketMax; b += BUCKET_SIZE) buckets[b] = 0
  for (const len of sessionLengths) {
    const b = Math.floor(len / BUCKET_SIZE) * BUCKET_SIZE
    buckets[b] = (buckets[b] ?? 0) + 1
  }
  return Object.entries(buckets).map(([min, count]) => ({
    min: Number(min),
    bucket: BUCKET_LABEL(Number(min)),
    count,
  }))
}

function buildHistogramDataByDimension(
  byDim: Record<string, number[]>,
  dimKeys: string[]
): { bucket: string; min: number; [key: string]: string | number }[] {
  if (dimKeys.length === 0) return []
  const allMins = new Set<number>()
  for (const arr of Object.values(byDim)) {
    for (const len of arr) {
      const b = Math.floor(len / BUCKET_SIZE) * BUCKET_SIZE
      allMins.add(b)
    }
  }
  const sortedMins = [...allMins].sort((a, b) => a - b)
  return sortedMins.map((min) => {
    const row: { bucket: string; min: number; [key: string]: string | number } = {
      bucket: BUCKET_LABEL(min),
      min,
    }
    for (const key of dimKeys) {
      const arr = byDim[key] ?? []
      let count = 0
      for (const len of arr) {
        const b = Math.floor(len / BUCKET_SIZE) * BUCKET_SIZE
        if (b === min) count++
      }
      row[key] = count
    }
    return row
  })
}

type Props = {
  data: RawRow[]
  dimension: Dimension
  onDimensionChange: (d: Dimension) => void
}

export function SessionHistogramWithDimension({ data, dimension, onDimensionChange }: Props) {
  const { all, byDim, dimKeys } = getSessionLengthsByDimension(data, dimension)
  const hasBreakout = dimKeys.length > 0
  const chartData = hasBreakout ? buildHistogramDataByDimension(byDim, dimKeys) : buildHistogramData(all)

  const config: Record<string, { label: string; color: string }> = {}
  if (hasBreakout) {
    dimKeys.forEach((k, i) => {
      config[k] = { label: k, color: COLORS[i % COLORS.length] }
    })
  } else {
    config.count = { label: "Sessions", color: "#8b5cf6" }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <div>
          <CardTitle>Game Session Length Distribution</CardTitle>
          <CardDescription>Histogram of session lengths for the selected date range</CardDescription>
        </div>
        <DimensionSelector value={dimension} onChange={onDimensionChange} />
      </CardHeader>
      <CardContent>
        <ChartContainer config={config} className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 5, right: 10, left: 10, bottom: 0 }}>
              {hasBreakout ? (
                <>
                  <defs>
                    {dimKeys.map((key, i) => (
                      <linearGradient key={key} id={`histogram-grad-${key}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={COLORS[i % COLORS.length]} stopOpacity={0.8} />
                        <stop offset="95%" stopColor={COLORS[i % COLORS.length]} stopOpacity={0.3} />
                      </linearGradient>
                    ))}
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272e" vertical={false} />
                  <XAxis dataKey="bucket" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}K` : String(v))} />
                  <ChartTooltip content={<ChartTooltipContent formatter={(v) => [Number(v).toLocaleString() + " sessions", "Count"]} />} />
                  <Legend />
                  {dimKeys.map((key, i) => (
                    <Bar
                      key={key}
                      dataKey={key}
                      stackId="a"
                      fill={`url(#histogram-grad-${key})`}
                      radius={i === dimKeys.length - 1 ? [4, 4, 0, 0] : 0}
                      name={key}
                    />
                  ))}
                </>
              ) : (
                <>
                  <defs>
                    <linearGradient id="histogramGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.3} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272e" vertical={false} />
                  <XAxis dataKey="bucket" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}K` : String(v))} />
                  <ChartTooltip content={<ChartTooltipContent formatter={(v) => [Number(v).toLocaleString() + " sessions", "Count"]} />} />
                  <Bar dataKey="count" fill="url(#histogramGradient)" radius={[4, 4, 0, 0]} name="Sessions" />
                </>
              )}
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
