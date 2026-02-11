import { NextRequest, NextResponse } from "next/server"
import OpenAI from "openai"
import { gameData, filterDataByDateRange } from "@/lib/game-data"

const CHART_INSTRUCTIONS = `
When the user asks for a chart, graph, or plot, you MUST include a JSON chart specification in your response.

For time series (one metric over time):
\`\`\`json
{"chartType":"bar","xKey":"date","yKey":"revenue","title":"Daily Revenue"}
\`\`\`
- chartType: "line" | "bar" | "area"
- xKey: always "date"
- yKey: "dau" | "revenue" | "avgSessionLength"

For CORRELATION between two metrics (scatter plot with one variable on x-axis, another on y-axis):
\`\`\`json
{"chartType":"scatter","xKey":"dau","yKey":"revenue","title":"Correlation: DAU vs Revenue"}
\`\`\`
- chartType: MUST be "scatter"
- xKey: "dau" | "revenue" | "avgSessionLength" (metric for x-axis)
- yKey: "dau" | "revenue" | "avgSessionLength" (metric for y-axis, must differ from xKey)
- title: e.g. "Correlation: DAU vs Revenue"

When user asks for "correlation graph", "scatter plot", "DAU vs revenue", "relationship between X and Y", ALWAYS use chartType "scatter" with the two metrics as xKey and yKey.`

const STATS_INSTRUCTIONS = `
When the user asks for statistical calculations (mean, median, standard deviation, variance, min, max, sum, percentile, correlation between columns), you MUST include a JSON stats specification. This uses NumPy for accurate calculations.

Use a fenced JSON code block with the exact format:
\`\`\`json
{"statsOp":"std","column":"revenue","description":"Standard deviation of revenue"}
\`\`\`

Valid statsOp: "mean" | "median" | "std" | "variance" | "min" | "max" | "sum" | "percentile" | "correlation"
Valid column: "dau" | "revenue" | "avgSessionLength"
- For "percentile", add "percentile": 50 (or 25, 75, etc.)
- For "correlation", add "column2": "dau" | "revenue" | "avgSessionLength"
- description: brief human-readable description of what is being computed`

const systemPrompt = `You are a helpful assistant for a Game Analytics Dashboard. The app shows:
- Daily Active Users (DAU)
- Daily Revenue
- Average Session Length (minutes)
- A histogram of session length distribution

Data schema: each day has date, dateIso, dau, revenue, avgSessionLength. Data ranges from 2026-01-01 to 2026-02-22.
${CHART_INSTRUCTIONS}
${STATS_INSTRUCTIONS}

Answer questions about the metrics, how to interpret the charts, or general analytics questions. Be concise and friendly. When asked for a chart, include the chart JSON block. When asked for statistics (mean, std, median, correlation, etc.), include the stats JSON block. Use exactly one JSON block per response.`

const VALID_CHART_TYPES = ["line", "bar", "area", "scatter"] as const
const VALID_Y_KEYS = ["dau", "revenue", "avgSessionLength"] as const
const VALID_STATS_OPS = ["mean", "median", "std", "variance", "min", "max", "sum", "percentile", "correlation"] as const

function extractChartSpec(content: string): {
  spec: { chartType: string; xKey: string; yKey: string; title: string } | null
  text: string
} {
  const block = content.match(/```(?:json)?\s*([\s\S]*?)```/)
  if (!block) return { spec: null, text: content }
  try {
    const parsed = JSON.parse(block[1].trim()) as Record<string, unknown>
    if (
      typeof parsed.chartType === "string" &&
      typeof parsed.xKey === "string" &&
      typeof parsed.yKey === "string" &&
      typeof parsed.title === "string" &&
      VALID_CHART_TYPES.includes(parsed.chartType as (typeof VALID_CHART_TYPES)[number]) &&
      VALID_Y_KEYS.includes(parsed.yKey as (typeof VALID_Y_KEYS)[number])
    ) {
      const xValid = parsed.chartType === "scatter"
        ? VALID_Y_KEYS.includes(parsed.xKey as (typeof VALID_Y_KEYS)[number])
        : parsed.xKey === "date"
      if (xValid && (parsed.chartType !== "scatter" || parsed.xKey !== parsed.yKey)) {
        return {
          spec: parsed as { chartType: "line" | "bar" | "area" | "scatter"; xKey: string; yKey: "dau" | "revenue" | "avgSessionLength"; title: string },
          text: content.replace(block[0], "").trim(),
        }
      }
    }
  } catch {
    // ignore
  }
  return { spec: null, text: content }
}

type StatsSpec = {
  statsOp: (typeof VALID_STATS_OPS)[number]
  column: (typeof VALID_Y_KEYS)[number]
  column2?: (typeof VALID_Y_KEYS)[number]
  percentile?: number
  description?: string
}

function extractStatsSpec(content: string): { spec: StatsSpec | null; text: string } {
  const block = content.match(/```(?:json)?\s*([\s\S]*?)```/)
  if (!block) return { spec: null, text: content }
  try {
    const parsed = JSON.parse(block[1].trim()) as Record<string, unknown>
    if (
      typeof parsed.statsOp === "string" &&
      typeof parsed.column === "string" &&
      VALID_STATS_OPS.includes(parsed.statsOp as (typeof VALID_STATS_OPS)[number]) &&
      VALID_Y_KEYS.includes(parsed.column as (typeof VALID_Y_KEYS)[number])
    ) {
      const spec: StatsSpec = {
        statsOp: parsed.statsOp as StatsSpec["statsOp"],
        column: parsed.column as StatsSpec["column"],
      }
      if (parsed.column2 && VALID_Y_KEYS.includes(parsed.column2 as (typeof VALID_Y_KEYS)[number])) {
        spec.column2 = parsed.column2 as StatsSpec["column2"]
      }
      if (typeof parsed.percentile === "number") spec.percentile = parsed.percentile
      if (typeof parsed.description === "string") spec.description = parsed.description
      return { spec, text: content.replace(block[0], "").trim() }
    }
  } catch {
    // ignore
  }
  return { spec: null, text: content }
}

async function fetchStatsResult(
  statsUrl: string,
  spec: StatsSpec,
  data: { date: string; dateIso: string; dau: number; revenue: number; avgSessionLength: number }[]
): Promise<{ value: number; operation: string; column: string }> {
  const body: Record<string, unknown> = {
    operation: spec.statsOp,
    column: spec.column,
    data,
  }
  if (spec.column2) body.column2 = spec.column2
  if (spec.percentile != null) body.percentile = spec.percentile

  const endpoint = statsUrl.replace(/\/$/, "").endsWith("/stats")
    ? statsUrl.replace(/\/$/, "")
    : `${statsUrl.replace(/\/$/, "")}/stats`
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error((err as { detail?: string }).detail ?? `Stats service error: ${res.status}`)
  }
  return res.json()
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.OPENROUTER_API_KEY
  if (!apiKey) {
    return NextResponse.json(
      { error: "OpenRouter API key is not configured. Add OPENROUTER_API_KEY to .env.local." },
      { status: 503 }
    )
  }

  let body: {
    messages: { role: "user" | "assistant" | "system"; content: string }[]
    dateRange?: { startIso: string; endIso: string }
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 })
  }

  const { messages, dateRange } = body
  if (!Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json(
      { error: "Request body must include a non-empty messages array." },
      { status: 400 }
    )
  }

  const startIso = dateRange?.startIso ?? gameData[0]?.dateIso ?? ""
  const endIso = dateRange?.endIso ?? gameData[gameData.length - 1]?.dateIso ?? ""
  const filteredData = filterDataByDateRange(gameData, startIso, endIso)

  const client = new OpenAI({
    apiKey,
    baseURL: "https://openrouter.ai/api/v1",
  })

  try {
    const completion = await client.chat.completions.create({
      model: "openai/gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        ...messages.map((m: { role: "user" | "assistant" | "system"; content: string }) => ({
          role: m.role,
          content: m.content,
        })),
      ],
      max_tokens: 1024,
    })

    const raw = completion.choices[0]?.message?.content ?? ""
    const chartResult = extractChartSpec(raw)
    const statsResult = extractStatsSpec(raw)

    let text = chartResult.spec ? chartResult.text : statsResult.text
    if (!chartResult.spec && !statsResult.spec) text = raw

    const res: {
      content: string
      chart?: { spec: typeof chartResult.spec; data: typeof filteredData }
      stats?: { value: number; operation: string; column: string; description?: string }
    } = { content: text }

    if (chartResult.spec) {
      res.chart = { spec: chartResult.spec, data: filteredData }
    }

    if (statsResult.spec) {
      const statsUrl =
        process.env.STATS_SERVICE_URL ??
        (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}/api/stats` : null)
      if (statsUrl) {
        try {
          const statsData = await fetchStatsResult(statsUrl, statsResult.spec, filteredData)
          res.stats = {
            value: statsData.value,
            operation: statsData.operation,
            column: statsData.column,
            description: statsResult.spec.description,
          }
        } catch (statsErr) {
          res.content = `${text}\n\n_Stats service unavailable: ${statsErr instanceof Error ? statsErr.message : "unknown error"}_`
        }
      } else {
        res.content = `${text}\n\n_Set STATS_SERVICE_URL in .env.local and run the Python stats service (see python-stats/README.md) to enable statistical calculations._`
      }
    }

    return NextResponse.json(res)
  } catch (err) {
    const message = err instanceof Error ? err.message : "OpenRouter request failed"
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
