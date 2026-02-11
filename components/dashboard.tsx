"use client"

import { useDashboard } from "@/lib/dashboard-context"
import { DateRangeSelector } from "@/components/date-range-selector"
import { KpiCard } from "@/components/kpi-card"
import { DauChart } from "@/components/dau-chart"
import { RevenueChart } from "@/components/revenue-chart"
import { SessionChart } from "@/components/session-chart"
import { SessionLengthHistogram } from "@/components/session-length-histogram"

export function Dashboard() {
  const {
    dateRange,
    setDateRange,
    filteredData,
    sessionLengths,
    latest,
    averages,
    minIso,
    maxIso,
  } = useDashboard()

  return (
    <>
      <div className="mb-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-foreground text-balance">
              Dashboard
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Key performance metrics for the selected date range. Default: last 30 days.
              Averages: {averages.dau.toLocaleString()} DAU, $
              {averages.revenue.toLocaleString()} rev, {averages.avgSessionLength}m
              sessions.
            </p>
          </div>
          <DateRangeSelector
            value={dateRange}
            onChange={setDateRange}
            minIso={minIso}
            maxIso={maxIso}
            label="Date range"
          />
        </div>
      </div>

      <section aria-label="Key metrics" className="grid grid-cols-1 gap-4 md:grid-cols-3 mb-8">
        <KpiCard
          title="Daily Active Users"
          value={latest.dau.value.toLocaleString()}
          change={latest.dau.change}
          subtitle="vs previous day"
        />
        <KpiCard
          title="Daily Revenue"
          value={`$${latest.revenue.value.toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`}
          change={latest.revenue.change}
          subtitle="vs previous day"
        />
        <KpiCard
          title="Avg. Session Length"
          value={`${latest.avgSessionLength.value} min`}
          change={latest.avgSessionLength.change}
          subtitle="vs previous day"
        />
      </section>

      <section aria-label="Detailed charts" className="grid grid-cols-1 gap-4 lg:grid-cols-2 mb-8">
        <DauChart data={filteredData} />
        <RevenueChart data={filteredData} />
      </section>

      <section aria-label="Session length chart" className="mb-8">
        <SessionChart data={filteredData} />
      </section>

      <section aria-label="Session length distribution" className="mb-8">
        <SessionLengthHistogram sessionLengths={sessionLengths} />
      </section>
    </>
  )
}
