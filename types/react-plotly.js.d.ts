declare module "react-plotly.js" {
  import type { ComponentType } from "react"
  interface PlotParams {
    data: unknown[]
    layout?: Record<string, unknown>
    config?: Record<string, unknown>
    useResizeHandler?: boolean
    className?: string
    style?: React.CSSProperties
  }
  const Plot: ComponentType<PlotParams>
  export default Plot
}
