"use client"

import {
  Line,
  LineChart,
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
import { type DailyMetric } from "@/lib/game-data"

export function SessionChart({
  data,
  headerExtra,
}: {
  data: DailyMetric[]
  headerExtra?: React.ReactNode
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <div>
          <CardTitle>Avg. Session Length</CardTitle>
          <CardDescription>
            Average session duration for the selected date range
          </CardDescription>
        </div>
        {headerExtra}
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={{
            avgSessionLength: {
              label: "Avg. Session Length",
              color: "#f59e0b",
            },
          }}
          className="h-[300px]"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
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
                domain={["dataMin - 2", "dataMax + 2"]}
                tickFormatter={(val) => `${val}m`}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value) => value + " min"}
                  />
                }
              />
              <Line
                type="monotone"
                dataKey="avgSessionLength"
                stroke="#f59e0b"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0, fill: "#f59e0b" }}
                name="Avg. Session Length"
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
