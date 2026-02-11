"use client"

import { useState, useRef, useEffect } from "react"
import { cn } from "@/lib/utils"
import { useDashboard } from "@/lib/dashboard-context"
import { ChatChart, type ChartSpec } from "@/components/chat-chart"
import type { DailyMetric } from "@/lib/game-data"

type StatsResult = {
  value: number
  operation: string
  column: string
  description?: string
}

type Message = {
  id: string
  role: "user" | "assistant"
  content: string
  chart?: { spec: ChartSpec; data: DailyMetric[] }
  stats?: StatsResult
}

export function ChatBot() {
  const { dateRange } = useDashboard()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const listEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (open && messages.length > 0) listEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [open, messages])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const text = input.trim()
    if (!text || loading) return

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
    }
    setMessages((prev) => [...prev, userMessage])
    setInput("")
    setLoading(true)
    setError(null)

    const chatMessages = [...messages, userMessage].map((m) => ({
      role: m.role,
      content: m.content,
    }))

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: chatMessages,
          dateRange: { startIso: dateRange.startIso, endIso: dateRange.endIso },
        }),
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error ?? "Something went wrong")
        setLoading(false)
        return
      }

      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.content ?? "",
        chart: data.chart,
        stats: data.stats,
      }
      setMessages((prev) => [...prev, assistantMessage])
    } catch {
      setError("Failed to send message. Check your connection.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background"
        aria-label={open ? "Close chat" : "Open chat"}
      >
        <svg
          className={cn("h-6 w-6 transition", open && "rotate-90")}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.864 9.864 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
      </button>

      {open && (
        <div className="fixed inset-4 z-40 flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl sm:inset-6 lg:inset-8">
          <div className="flex shrink-0 flex-row items-center justify-between border-b border-border px-4 py-3">
            <div>
              <h3 className="font-semibold text-card-foreground">Game Analytics Assistant</h3>
              <p className="text-xs text-muted-foreground">Ask about DAU, revenue, session length, request charts, or statistical calculations (NumPy).</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
              aria-label="Close chat"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4">
            {messages.length === 0 && (
              <p className="py-4 text-center text-sm text-muted-foreground">
                Try: &quot;Show me a chart of revenue&quot;, &quot;What&apos;s the standard deviation of DAU?&quot;, or &quot;Correlation between revenue and session length&quot;
              </p>
            )}
            {messages.map((m) => (
              <div key={m.id} className="mb-3 flex flex-col items-end gap-1">
                {m.role === "user" ? (
                  <div className="max-w-[85%] self-end rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground">
                    {m.content}
                  </div>
                ) : (
                  <div className="flex w-full max-w-[100%] flex-col items-start gap-2">
                    {m.chart && (
                      <ChatChart spec={m.chart.spec} data={m.chart.data} />
                    )}
                    {m.stats && (
                      <div className="rounded-lg border border-primary/30 bg-primary/10 px-4 py-3">
                        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                          {m.stats.description ?? `${m.stats.operation} of ${m.stats.column}`}
                        </p>
                        <p className="mt-1 text-xl font-bold text-foreground tabular-nums">
                          {m.stats.operation === "correlation"
                            ? m.stats.value.toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
                            : m.stats.column === "revenue"
                              ? `$${m.stats.value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                              : m.stats.column === "dau"
                                ? m.stats.value.toLocaleString(undefined, { maximumFractionDigits: 0 })
                                : m.stats.value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                        <p className="text-xs text-muted-foreground">Statistical calculation</p>
                      </div>
                    )}
                    {m.content && (
                      <div className="rounded-lg bg-secondary px-3 py-2 text-sm text-secondary-foreground">
                        {m.content}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="mb-3 mr-auto max-w-[85%] rounded-lg bg-secondary px-3 py-2 text-sm text-muted-foreground">
                Thinking…
              </div>
            )}
            {error && (
              <div className="mb-3 rounded-lg border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            )}
            <div ref={listEndRef} />
          </div>

          <form onSubmit={handleSubmit} className="shrink-0 border-t border-border p-4">
            <div className="flex gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault()
                    handleSubmit(e)
                  }
                }}
                placeholder="Ask about the dashboard, request a chart, or statistical calculations..."
                rows={1}
                disabled={loading}
                className="min-h-[44px] flex-1 resize-none rounded-lg border border-border bg-secondary px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
              >
                Send
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  )
}
