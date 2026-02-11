"use client"

import { cn } from "@/lib/utils"
import type { Dimension } from "@/lib/game-data"

type DimensionSelectorProps = {
  value: Dimension
  onChange: (d: Dimension) => void
  className?: string
  label?: string
}

const OPTIONS: { value: Dimension; label: string }[] = [
  { value: "none", label: "Total" },
  { value: "country", label: "By country" },
  { value: "platform", label: "By platform" },
]

export function DimensionSelector({
  value,
  onChange,
  className,
  label = "Break out",
}: DimensionSelectorProps) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {label && (
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
      )}
      <div className="flex rounded-md border border-border bg-secondary p-0.5">
        {OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "rounded px-2 py-1 text-xs font-medium transition",
              value === opt.value
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  )
}
