"use client"

import {
  Bar,
  BarChart,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
const BUCKET_SIZE = 5 // minutes
const BUCKET_LABEL = (min: number) => `${min}-${min + BUCKET_SIZE}m`

function buildHistogramData(sessionLengths: number[]): { bucket: string; count: number; min: number }[] {
  if (sessionLengths.length === 0)
    return []
  let minVal = sessionLengths[0]
  let maxVal = sessionLengths[0]
  for (let i = 1; i < sessionLengths.length; i++) {
    if (sessionLengths[i] < minVal) minVal = sessionLengths[i]
    if (sessionLengths[i] > maxVal) maxVal = sessionLengths[i]
  }
  const bucketMin = Math.floor(minVal / BUCKET_SIZE) * BUCKET_SIZE
  const bucketMax = Math.ceil(maxVal / BUCKET_SIZE) * BUCKET_SIZE
  const buckets: Record<number, number> = {}
  for (let b = bucketMin; b < bucketMax; b += BUCKET_SIZE) {
    buckets[b] = 0
  }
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

type SessionLengthHistogramProps = {
  sessionLengths: number[]
}

export function SessionLengthHistogram({
  sessionLengths,
}: SessionLengthHistogramProps) {
  const data = buildHistogramData(sessionLengths)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Session Length Distribution</CardTitle>
        <CardDescription>
          Histogram of session lengths for the selected date range
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={{
            count: {
              label: "Sessions",
              color: "#8b5cf6",
            },
          }}
          className="h-[300px]"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 5, right: 10, left: 10, bottom: 0 }}
            >
              <defs>
                <linearGradient id="histogramGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.3} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#27272e"
                vertical={false}
              />
              <XAxis
                dataKey="bucket"
                stroke="#71717a"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#71717a"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => val >= 1000 ? `${(val / 1000).toFixed(1)}K` : String(val)}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value) => [Number(value).toLocaleString() + " sessions", "Count"]}
                  />
                }
              />
              <Bar
                dataKey="count"
                fill="url(#histogramGradient)"
                radius={[4, 4, 0, 0]}
                name="Sessions"
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
