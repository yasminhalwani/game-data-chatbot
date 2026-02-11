"use client"

import { useState } from "react"
import { useDashboard } from "@/lib/dashboard-context"
import { DateRangeSelector } from "@/components/date-range-selector"
import { MetricChart } from "@/components/metric-chart"
import { SessionHistogramWithDimension } from "@/components/session-histogram-with-dimension"
import type { Dimension } from "@/lib/game-data"
import { cn } from "@/lib/utils"

const TABS = [
  { id: "audience", label: "Audience" },
  { id: "engagement", label: "Engagement" },
  { id: "monetization", label: "Monetization" },
] as const

export function Dashboard() {
  const { dateRange, setDateRange, filteredData, minIso, maxIso } = useDashboard()
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]["id"]>("audience")
  const [dims, setDims] = useState<Record<string, Dimension>>({})

  const setDim = (chartId: string) => (d: Dimension) => {
    setDims((prev) => ({ ...prev, [chartId]: d }))
  }
  const dim = (chartId: string) => dims[chartId] ?? "none"

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground text-balance">
            Game Analytics Dashboard
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Audience, engagement, and monetization metrics. Select date range and break out by country or platform per chart.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <DateRangeSelector
            value={dateRange}
            onChange={setDateRange}
            minIso={minIso}
            maxIso={maxIso}
            label="Date range"
          />
          <a
            href={`/api/export/csv?start=${dateRange.startIso}&end=${dateRange.endIso}`}
            download
            className="inline-flex items-center gap-2 rounded-md border border-border bg-secondary px-3 py-2 text-sm font-medium text-foreground hover:bg-secondary/80 transition-colors"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Export CSV
          </a>
        </div>
      </div>

      <div className="mb-6 flex gap-1 rounded-lg border border-border bg-secondary/50 p-1">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex-1 rounded-md px-4 py-2 text-sm font-medium transition",
              activeTab === tab.id
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "audience" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <MetricChart
              title="Daily Impressions"
              description="Total ad/content impressions"
              metric="impressions"
              data={filteredData}
              dimension={dim("audience-impressions")}
              onDimensionChange={setDim("audience-impressions")}
              chartType="area"
              valueFormat={(v) => v >= 1000 ? `${(v / 1000).toFixed(1)}K` : String(v)}
            />
            <MetricChart
              title="Daily Clicks"
              description="Total clicks"
              metric="clicks"
              data={filteredData}
              dimension={dim("audience-clicks")}
              onDimensionChange={setDim("audience-clicks")}
              chartType="area"
              valueFormat={(v) => v >= 1000 ? `${(v / 1000).toFixed(1)}K` : String(v)}
            />
            <MetricChart
              title="Daily Plays"
              description="Total video/audio plays"
              metric="plays"
              data={filteredData}
              dimension={dim("audience-plays")}
              onDimensionChange={setDim("audience-plays")}
              chartType="area"
              valueFormat={(v) => v >= 1000 ? `${(v / 1000).toFixed(1)}K` : String(v)}
            />
            <MetricChart
              title="CTR (Click-through Rate)"
              description="Clicks / Impressions"
              metric="ctr"
              data={filteredData}
              dimension={dim("audience-ctr")}
              onDimensionChange={setDim("audience-ctr")}
              chartType="line"
              valueFormat={(v) => `${v}%`}
            />
          </div>
        </div>
      )}

      {activeTab === "engagement" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <MetricChart
              title="Daily Active Users"
              description="Unique players per day"
              metric="dau"
              data={filteredData}
              dimension={dim("engagement-dau")}
              onDimensionChange={setDim("engagement-dau")}
              chartType="area"
              valueFormat={(v) => v >= 1000 ? `${(v / 1000).toFixed(1)}K` : String(v)}
            />
            <MetricChart
              title="Peak Daily CCU"
              description="Peak concurrent users per day"
              metric="ccu"
              data={filteredData}
              dimension={dim("engagement-ccu")}
              onDimensionChange={setDim("engagement-ccu")}
              chartType="area"
              valueFormat={(v) => v >= 1000 ? `${(v / 1000).toFixed(1)}K` : String(v)}
            />
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <MetricChart
              title="Average Game Session Length"
              description="Daily average session length (minutes)"
              metric="avgSessionLength"
              data={filteredData}
              dimension={dim("engagement-avg-session")}
              onDimensionChange={setDim("engagement-avg-session")}
              chartType="line"
              valueFormat={(v) => `${v} min`}
            />
            <SessionHistogramWithDimension
              data={filteredData}
              dimension={dim("engagement-histogram")}
              onDimensionChange={setDim("engagement-histogram")}
            />
          </div>
        </div>
      )}

      {activeTab === "monetization" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <MetricChart
              title="Daily Revenue"
              description="Revenue generated per day"
              metric="revenue"
              data={filteredData}
              dimension={dim("monetization-revenue")}
              onDimensionChange={setDim("monetization-revenue")}
              chartType="bar"
              valueFormat={(v) => `$${(v / 1000).toFixed(1)}K`}
            />
            <MetricChart
              title="ARPU (Average Revenue Per User)"
              description="Revenue / DAU per day"
              metric="arpu"
              data={filteredData}
              dimension={dim("monetization-arpu")}
              onDimensionChange={setDim("monetization-arpu")}
              chartType="line"
              valueFormat={(v) => `$${v.toFixed(2)}`}
            />
          </div>
        </div>
      )}
    </>
  )
}
