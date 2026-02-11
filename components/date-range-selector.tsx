"use client"

import { cn } from "@/lib/utils"

export type DateRange = { startIso: string; endIso: string }

type DateRangeSelectorProps = {
  value: DateRange
  onChange: (range: DateRange) => void
  minIso: string
  maxIso: string
  className?: string
  label?: string
}

export function DateRangeSelector({
  value,
  onChange,
  minIso,
  maxIso,
  className,
  label = "Date range",
}: DateRangeSelectorProps) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {label && (
        <span className="text-xs font-medium text-muted-foreground">
          {label}
        </span>
      )}
      <input
        type="date"
        aria-label="Start date"
        min={minIso}
        max={maxIso}
        value={value.startIso}
        onChange={(e) =>
          onChange({
            ...value,
            startIso: e.target.value,
          })
        }
        className="h-8 rounded-md border border-border bg-secondary px-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
      />
      <span className="text-muted-foreground">→</span>
      <input
        type="date"
        aria-label="End date"
        min={minIso}
        max={maxIso}
        value={value.endIso}
        onChange={(e) =>
          onChange({
            ...value,
            endIso: e.target.value,
          })
        }
        className="h-8 rounded-md border border-border bg-secondary px-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
      />
    </div>
  )
}
