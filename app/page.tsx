import { gameData, getLatestMetrics, getAverages } from "@/lib/game-data"
import { KpiCard } from "@/components/kpi-card"
import { DauChart } from "@/components/dau-chart"
import { RevenueChart } from "@/components/revenue-chart"
import { SessionChart } from "@/components/session-chart"
import { OverviewChart } from "@/components/overview-chart"
import { DataTable } from "@/components/data-table"

export default function Home() {
  const latest = getLatestMetrics()
  const averages = getAverages()

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <svg
                className="h-4 w-4 text-primary-foreground"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z"
                />
              </svg>
            </div>
            <h1 className="text-lg font-semibold text-foreground">
              Game Analytics
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-secondary px-3 py-1.5 text-xs font-medium text-muted-foreground">
              Last 30 Days
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-foreground text-balance">
            Dashboard
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Key performance metrics for your game over the last 30 days.
            Averages: {averages.dau.toLocaleString()} DAU, $
            {averages.revenue.toLocaleString()} rev, {averages.avgSessionLength}
            m sessions.
          </p>
        </div>

        {/* KPI Cards */}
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

        {/* Overview Chart */}
        <section aria-label="Metrics overview" className="mb-8">
          <OverviewChart data={gameData} />
        </section>

        {/* Individual Charts */}
        <section aria-label="Detailed charts" className="grid grid-cols-1 gap-4 lg:grid-cols-2 mb-8">
          <DauChart data={gameData} />
          <RevenueChart data={gameData} />
        </section>

        <section aria-label="Session length chart" className="grid grid-cols-1 gap-4 lg:grid-cols-2 mb-8">
          <SessionChart data={gameData} />
          <DataTable data={gameData} />
        </section>
      </main>
    </div>
  )
}
