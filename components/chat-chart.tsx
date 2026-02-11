"use client"

import React from "react"
import dynamic from "next/dynamic"
import type { DailyMetric } from "@/lib/game-data"

type PlotProps = {
  data: unknown[]
  layout?: Record<string, unknown>
  config?: Record<string, unknown>
  useResizeHandler?: boolean
  className?: string
  style?: React.CSSProperties
}
const Plot = dynamic(
  () => import("react-plotly.js") as Promise<{ default: React.ComponentType<PlotProps> }>,
  { ssr: false }
)

export type MetricKey = "dau" | "revenue" | "avgSessionLength" | "impressions" | "clicks" | "plays" | "ctr"
export type ChartSpec = {
  chartType: "line" | "bar" | "area" | "scatter"
  xKey: "date" | MetricKey
  yKey: MetricKey
  title: string
}

const COLORS: Record<MetricKey, string> = {
  dau: "#3b82f6",
  revenue: "#10b981",
  avgSessionLength: "#f59e0b",
  impressions: "#8b5cf6",
  clicks: "#06b6d4",
  plays: "#ec4899",
  ctr: "#84cc16",
}
const LABELS: Record<MetricKey, string> = {
  dau: "Daily Active Users",
  revenue: "Revenue",
  avgSessionLength: "Avg. Session Length (min)",
  impressions: "Impressions",
  clicks: "Clicks",
  plays: "Plays",
  ctr: "CTR (%)",
}

function getTickFormat(key: MetricKey) {
  if (key === "revenue") return "$,.2s"
  if (key === "ctr") return ".2f"
  if (key === "dau" || key === "impressions" || key === "clicks" || key === "plays") return ",.0s"
  return ".1f"
}

function buildPlotlyFigure(spec: ChartSpec, data: DailyMetric[]) {
  const isScatter = spec.chartType === "scatter"
  const x = data.map((d) =>
    isScatter ? (d[spec.xKey as keyof DailyMetric] as number) : d.date
  )
  const y = data.map((d) => {
    const v = d[spec.yKey]
    if (spec.yKey === "ctr" && v == null) {
      const imp = d.impressions ?? 0
      const clk = d.clicks ?? 0
      return imp > 0 ? (clk / imp) * 100 : 0
    }
    return typeof v === "number" ? v : 0
  })
  const color = COLORS[spec.yKey]
  const label = LABELS[spec.yKey]
  const xLabel = isScatter && spec.xKey !== "date" ? LABELS[spec.xKey as MetricKey] : "Date"

  const xTickFormat = isScatter && spec.xKey !== "date" ? getTickFormat(spec.xKey as MetricKey) : undefined
  const yTickFormat = getTickFormat(spec.yKey)

  let trace: Record<string, unknown>
  if (spec.chartType === "scatter") {
    trace = {
      type: "scatter",
      mode: "markers",
      x,
      y,
      name: `${xLabel} vs ${label}`,
      marker: {
        size: 8,
        color,
        line: { color, width: 1 },
      },
      text: data.map((d) => d.date),
      hovertemplate: "%{text}<br>" + xLabel + ": %{x}<br>" + label + ": %{y}<extra></extra>",
    }
  } else if (spec.chartType === "bar") {
    trace = {
      type: "bar",
      x,
      y,
      name: label,
      marker: {
        color,
        line: { color, width: 1 },
      },
    }
  } else if (spec.chartType === "area") {
    trace = {
      type: "scatter",
      mode: "lines",
      x,
      y,
      name: label,
      fill: "tozeroy",
      line: { color, width: 2 },
      fillcolor: `rgba(${hexToRgb(color)}, 0.25)`,
    }
  } else {
    trace = {
      type: "scatter",
      mode: "lines",
      x,
      y,
      name: label,
      line: { color, width: 2 },
    }
  }

  const layout = {
    title: { text: spec.title, font: { size: 14 } },
    margin: { t: 40, r: 20, l: 50, b: 60 },
    plot_bgcolor: "rgba(17, 17, 24, 0.5)",
    paper_bgcolor: "rgba(17, 17, 24, 0.3)",
    font: { color: "#e4e4e7", size: 11 },
    xaxis: {
      title: isScatter ? { text: xLabel } : undefined,
      gridcolor: "rgba(39, 39, 46, 0.8)",
      zeroline: false,
      tickfont: { size: 10 },
      ...(xTickFormat && { tickformat: xTickFormat }),
    },
    yaxis: {
      title: isScatter ? { text: label } : undefined,
      gridcolor: "rgba(39, 39, 46, 0.8)",
      zeroline: false,
      tickformat: yTickFormat,
      tickfont: { size: 10 },
    },
    showlegend: false,
    hovermode: isScatter ? "closest" : "x unified",
  }

  const config = {
    displayModeBar: true,
    displaylogo: false,
    modeBarButtonsToRemove: ["lasso2d", "select2d"],
    responsive: true,
    toImageButtonOptions: { format: "png", filename: "chart", height: 600, width: 800, scale: 2 },
  }

  return { data: [trace], layout, config }
}

function hexToRgb(hex: string): string {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  if (!result) return "59, 130, 246"
  return `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
}

export function ChatChart({
  spec,
  data,
}: {
  spec: ChartSpec
  data: DailyMetric[]
}) {
  const { data: plotData, layout, config } = buildPlotlyFigure(spec, data)

  return (
    <div className="my-3 w-full overflow-hidden rounded-lg border border-border bg-card/50 p-3">
      <Plot
        data={plotData}
        layout={{ ...layout, height: 280, autosize: true }}
        config={config}
        useResizeHandler
        className="w-full"
        style={{ width: "100%", minHeight: 280 }}
      />
    </div>
  )
}
