"use client"

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Line,
  LineChart,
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
import {
  aggregateForChart,
  pivotForChart,
  type RawRow,
} from "@/lib/game-data"

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899"]

type MetricChartProps = {
  title: string
  description: string
  metric: keyof RawRow | "ctr" | "arpu"
  data: RawRow[]
  dimension: Dimension
  onDimensionChange: (d: Dimension) => void
  chartType?: "line" | "area" | "bar"
  valueFormat?: (v: number) => string
}

export function MetricChart({
  title,
  description,
  metric,
  data,
  dimension,
  onDimensionChange,
  chartType = "area",
  valueFormat = (v) => v.toLocaleString(),
}: MetricChartProps) {
  const metricKey = metric === "ctr" ? "ctr" : metric === "arpu" ? "arpu" : metric
  const agg = aggregateForChart(
    data,
    dimension,
    metricKey as keyof RawRow | "ctr" | "arpu"
  )
  const pivoted = pivotForChart(agg, dimension, metricKey)
  const seriesKeys =
    dimension === "none"
      ? ["value"]
      : [...new Set(agg.map((r) => (dimension === "country" ? r.country : r.platform) as string))]

  const config: Record<string, { label: string; color: string }> = {}
  seriesKeys.forEach((k, i) => {
    config[k] = { label: k, color: COLORS[i % COLORS.length] }
  })
  if (dimension === "none") config.value = { label: title, color: COLORS[0] }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <DimensionSelector value={dimension} onChange={onDimensionChange} />
      </CardHeader>
      <CardContent>
        <ChartContainer config={config} className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === "bar" ? (
              <BarChart data={pivoted} margin={{ top: 5, right: 10, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272e" vertical={false} />
                <XAxis dataKey="date" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => valueFormat(v)} />
                <ChartTooltip content={<ChartTooltipContent formatter={(v) => valueFormat(Number(v))} />} />
                {seriesKeys.map((key, i) => (
                  <Bar
                    key={key}
                    dataKey={key}
                    stackId="a"
                    fill={COLORS[i % COLORS.length]}
                    radius={i === seriesKeys.length - 1 ? [4, 4, 0, 0] : 0}
                    name={key}
                  />
                ))}
              </BarChart>
            ) : chartType === "line" ? (
              <LineChart data={pivoted} margin={{ top: 5, right: 10, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272e" vertical={false} />
                <XAxis dataKey="date" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => valueFormat(v)} />
                <ChartTooltip content={<ChartTooltipContent formatter={(v) => valueFormat(Number(v))} />} />
                <Legend />
                {seriesKeys.map((key, i) => (
                  <Line
                    key={key}
                    type="monotone"
                    dataKey={key}
                    stroke={COLORS[i % COLORS.length]}
                    strokeWidth={2}
                    dot={false}
                    name={key}
                  />
                ))}
              </LineChart>
            ) : (
              <AreaChart data={pivoted} margin={{ top: 5, right: 10, left: 10, bottom: 0 }}>
                <defs>
                  {seriesKeys.map((key, i) => (
                    <linearGradient key={key} id={`grad-${key}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={COLORS[i % COLORS.length]} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={COLORS[i % COLORS.length]} stopOpacity={0} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272e" vertical={false} />
                <XAxis dataKey="date" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => valueFormat(v)} />
                <ChartTooltip content={<ChartTooltipContent formatter={(v) => valueFormat(Number(v))} />} />
                <Legend />
                {seriesKeys.map((key, i) => (
                  <Area
                    key={key}
                    type="monotone"
                    dataKey={key}
                    stackId="a"
                    stroke={COLORS[i % COLORS.length]}
                    fill={`url(#grad-${key})`}
                    strokeWidth={2}
                    name={key}
                  />
                ))}
              </AreaChart>
            )}
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
