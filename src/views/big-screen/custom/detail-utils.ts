/** 详情大屏专属组件共享工具：配色、SVG 路径、数据归一化与状态语义 */

export interface SeriesData {
  xAxis: string[]
  series: Array<{ name: string; data: number[] }>
}

export interface ItemsData {
  items: Array<{
    name?: string
    label?: string
    value: number
    total?: number
    unit?: string
    color?: string
  }>
}

export interface TableData {
  columns: Array<{ key: string; label: string }>
  rows: Array<Record<string, string | number>>
}

export interface Point {
  x: number
  y: number
}

export type DetailTone = 'cyan' | 'green' | 'violet' | 'amber' | 'red'

export const DETAIL_PALETTE: readonly string[] = [
  '#4fc3ff',
  '#63e6be',
  '#b39dff',
  '#ffc86b',
  '#ff8f8f',
  '#5ad8e6',
  '#8fb8ff',
]

export const TONE_COLORS: Record<DetailTone, string> = {
  cyan: '#4fc3ff',
  green: '#63e6be',
  violet: '#b39dff',
  amber: '#ffc86b',
  red: '#ff8f8f',
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

export function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : fallback
  if (typeof value === 'string') {
    const matched = value.replace(/,/g, '').match(/-?\d+(\.\d+)?/)
    if (matched) {
      const parsed = Number(matched[0])
      return Number.isFinite(parsed) ? parsed : fallback
    }
  }
  return fallback
}

export function parsePercent(value: string | number | undefined, fallback = 0): number {
  return toNumber(value, fallback)
}

export function formatNumber(value: number, digits = 1): string {
  return value.toLocaleString('zh-CN', { maximumFractionDigits: digits })
}

export function getItemName(item: { name?: string; label?: string }, fallback = ''): string {
  return item.name || item.label || fallback
}

/** Catmull-Rom 插值转三次贝塞尔，生成平滑折线路径 */
export function buildSmoothPath(points: Point[]): string {
  if (points.length === 0) return ''
  const start = points[0] as Point
  if (points.length === 1) return `M ${start.x} ${start.y}`
  let path = `M ${start.x.toFixed(2)} ${start.y.toFixed(2)}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)] as Point
    const p1 = points[i] as Point
    const p2 = points[i + 1] as Point
    const p3 = points[Math.min(points.length - 1, i + 2)] as Point
    const c1x = p1.x + (p2.x - p0.x) / 6
    const c1y = p1.y + (p2.y - p0.y) / 6
    const c2x = p2.x - (p3.x - p1.x) / 6
    const c2y = p2.y - (p3.y - p1.y) / 6
    path += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`
  }
  return path
}

export function buildLinePath(points: Point[]): string {
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ')
}

export function buildAreaPath(points: Point[], baselineY: number, smooth = true): string {
  if (points.length === 0) return ''
  const line = smooth ? buildSmoothPath(points) : buildLinePath(points)
  const first = points[0] as Point
  const last = points[points.length - 1] as Point
  return `${line} L ${last.x.toFixed(2)} ${baselineY.toFixed(2)} L ${first.x.toFixed(2)} ${baselineY.toFixed(2)} Z`
}

/** 生成 SVG 圆弧路径（用于环形图） */
export function describeArc(cx: number, cy: number, radius: number, startAngle: number, endAngle: number): string {
  const toRad = (deg: number) => ((deg - 90) * Math.PI) / 180
  const start = { x: cx + radius * Math.cos(toRad(startAngle)), y: cy + radius * Math.sin(toRad(startAngle)) }
  const end = { x: cx + radius * Math.cos(toRad(endAngle)), y: cy + radius * Math.sin(toRad(endAngle)) }
  const largeArc = endAngle - startAngle > 180 ? 1 : 0
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`
}

export function normalizeSeries(raw: unknown, fallback: SeriesData): SeriesData {
  if (!isRecord(raw)) return fallback
  const xAxis = Array.isArray(raw.xAxis) ? raw.xAxis.map((v) => String(v)) : fallback.xAxis
  const series = Array.isArray(raw.series)
    ? raw.series
        .filter(isRecord)
        .map((item, index) => ({
          name: typeof item.name === 'string' ? item.name : fallback.series[index]?.name || `系列 ${index + 1}`,
          data: Array.isArray(item.data)
            ? item.data.map((v) => toNumber(v))
            : (fallback.series[index]?.data ?? []),
        }))
    : fallback.series
  return { xAxis, series }
}

export function normalizeItems(raw: unknown, fallback: ItemsData): ItemsData {
  if (!isRecord(raw) || !Array.isArray(raw.items)) return fallback
  const items = raw.items
    .filter(isRecord)
    .map((item, index) => ({
      name: typeof item.name === 'string' ? item.name : undefined,
      label: typeof item.label === 'string' ? item.label : undefined,
      value: toNumber(item.value),
      total: item.total === undefined ? undefined : toNumber(item.total),
      unit: typeof item.unit === 'string' ? item.unit : undefined,
      color: typeof item.color === 'string' ? item.color : DETAIL_PALETTE[index % DETAIL_PALETTE.length],
    }))
  return { items }
}

export function normalizeTable(raw: unknown, fallback: TableData): TableData {
  if (!isRecord(raw)) return fallback
  const columns = Array.isArray(raw.columns)
    ? raw.columns.filter(isRecord).map((col) => ({
        key: String(col.key ?? ''),
        label: typeof col.label === 'string' ? col.label : String(col.key ?? ''),
      }))
    : fallback.columns
  const rows = Array.isArray(raw.rows)
    ? raw.rows.filter(isRecord).map((row) => {
        const normalized: Record<string, string | number> = {}
        for (const [key, value] of Object.entries(row)) {
          normalized[key] = typeof value === 'number' || typeof value === 'string'
            ? value
            : value === null || value === undefined
              ? ''
              : String(value)
        }
        return normalized
      })
    : fallback.rows
  return { columns, rows }
}

/** 中文状态词映射到语义色 */
export function statusTone(status: string): DetailTone {
  if (/完成|良好|达标|正常|通过|已回款/.test(status)) return 'green'
  if (/预警|延迟|滞后|风险|低于|未达标/.test(status)) return 'red'
  if (/提升|关注|待办|进行中|验收/.test(status)) return 'amber'
  return 'cyan'
}

export function toneColor(tone: DetailTone): string {
  return TONE_COLORS[tone]
}
