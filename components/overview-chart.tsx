"use client"

import {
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
import { type DailyMetric } from "@/lib/game-data"

type NormalizedEntry = {
  date: string
  dau: number
  revenue: number
  avgSessionLength: number
}

function normalize(data: DailyMetric[]): NormalizedEntry[] {
  const maxDau = Math.max(...data.map((d) => d.dau))
  const maxRevenue = Math.max(...data.map((d) => d.revenue))
  const maxSession = Math.max(...data.map((d) => d.avgSessionLength))

  return data.map((d) => ({
    date: d.date,
    dau: Math.round((d.dau / maxDau) * 100),
    revenue: Math.round((d.revenue / maxRevenue) * 100),
    avgSessionLength: Math.round((d.avgSessionLength / maxSession) * 100),
  }))
}

export function OverviewChart({ data }: { data: DailyMetric[] }) {
  const normalized = normalize(data)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Metrics Overview</CardTitle>
        <CardDescription>
          All metrics normalized to a 0-100 scale for comparison
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={{
            dau: {
              label: "Daily Active Users",
              color: "#3b82f6",
            },
            revenue: {
              label: "Revenue",
              color: "#10b981",
            },
            avgSessionLength: {
              label: "Avg. Session",
              color: "#f59e0b",
            },
          }}
          className="h-[350px]"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={normalized}
              margin={{ top: 5, right: 10, left: 10, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#27272e"
                vertical={false}
              />
              <XAxis
                dataKey="date"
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
                domain={[0, 100]}
                tickFormatter={(val) => `${val}%`}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Legend
                verticalAlign="top"
                height={36}
                iconType="circle"
                iconSize={8}
                formatter={(value: string) => (
                  <span style={{ color: "#a1a1aa", fontSize: 12 }}>
                    {value}
                  </span>
                )}
              />
              <Line
                type="monotone"
                dataKey="dau"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={false}
                name="Daily Active Users"
              />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="#10b981"
                strokeWidth={2}
                dot={false}
                name="Revenue"
              />
              <Line
                type="monotone"
                dataKey="avgSessionLength"
                stroke="#f59e0b"
                strokeWidth={2}
                dot={false}
                name="Avg. Session"
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
