import { Dashboard } from "@/components/dashboard"

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-amber-500/30 bg-amber-500/10 px-6 py-2.5 text-center text-sm text-amber-900 dark:text-amber-200">
        <strong>Disclaimer:</strong> This dashboard uses randomly-generated data. It is not based on any real game data and is not associated with any actual game.
      </div>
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
              Data through Feb 22, 2026
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        <Dashboard />
      </main>
    </div>
  )
}
