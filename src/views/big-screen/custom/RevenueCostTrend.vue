<script lang="ts">
import type { ComponentOption } from '../component-options'

export default {
  label: '收支趋势利润带',
  options: [
    { key: 'showProfitBand', label: '显示利润带', type: 'switch', defaultValue: true },
    { key: 'showPoint', label: '显示月度节点', type: 'switch', defaultValue: true },
  ] satisfies ComponentOption[],
}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ScreenComponentOptions, ScreenDataSource } from '../types'
import { useDataSource } from '../presets/useDataSource'
import {
  buildAreaPath,
  buildSmoothPath,
  formatNumber,
  normalizeSeries,
  type Point,
  type SeriesData,
} from './detail-utils'

const props = withDefaults(
  defineProps<{
    title?: string
    dataSource?: ScreenDataSource | null
    options?: ScreenComponentOptions | null
  }>(),
  { title: '月度收入与成本趋势' },
)

const emit = defineEmits<{ itemClick: [item: { label: string; revenue: number; cost: number; profit: number }] }>()

const defaultData: SeriesData = {
  xAxis: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
  series: [
    { name: '营业收入', data: [820, 932, 901, 934, 1290, 1330, 1320, 1450, 1200, 980, 860, 950] },
    { name: '运营成本', data: [620, 732, 701, 734, 1090, 1130, 1120, 1250, 1000, 780, 660, 750] },
  ],
}

const { data, loading, error } = useDataSource<unknown>(props, defaultData)
const normalized = computed(() => normalizeSeries(data.value, defaultData))
const showProfitBand = computed(() => props.options?.showProfitBand !== false)
const showPoint = computed(() => props.options?.showPoint !== false)
const activeIndex = ref<number | null>(null)

const width = 600
const height = 228
const pad = { left: 18, right: 18, top: 24, bottom: 28 }
const plotWidth = width - pad.left - pad.right
const plotHeight = height - pad.top - pad.bottom
const baselineY = pad.top + plotHeight

const revenue = computed(() => normalized.value.series[0]?.data ?? [])
const cost = computed(() => normalized.value.series[1]?.data ?? [])
const maxValue = computed(() => Math.max(1, ...revenue.value, ...cost.value) * 1.12)

const xPositions = computed(() => {
  const count = normalized.value.xAxis.length
  if (count <= 1) return [pad.left + plotWidth / 2]
  return Array.from({ length: count }, (_, i) => pad.left + (i / (count - 1)) * plotWidth)
})

const toY = (value: number) => baselineY - (value / maxValue.value) * plotHeight

const revenuePoints = computed<Point[]>(() =>
  revenue.value.map((v, i) => ({ x: xPositions.value[i] ?? pad.left, y: toY(v) })),
)
const costPoints = computed<Point[]>(() =>
  cost.value.map((v, i) => ({ x: xPositions.value[i] ?? pad.left, y: toY(v) })),
)

const revenueLine = computed(() => buildSmoothPath(revenuePoints.value))
const costLine = computed(() => buildSmoothPath(costPoints.value))
const revenueArea = computed(() => buildAreaPath(revenuePoints.value, baselineY))
const costArea = computed(() => buildAreaPath(costPoints.value, baselineY))

/** 收入线与成本线反向拼接，构成利润带 */
const profitBand = computed(() => {
  const upper = buildSmoothPath(revenuePoints.value)
  const reversed = [...costPoints.value].reverse()
  const lower = reversed
    .map((p, i) => `${i === 0 ? 'L' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
    .join(' ')
  return `${upper} ${lower} Z`
})

const profits = computed(() => revenue.value.map((v, i) => v - (cost.value[i] ?? 0)))
const totalProfit = computed(() => profits.value.reduce((sum, v) => sum + v, 0))
const gridRows = [0, 0.25, 0.5, 0.75, 1]

function pick(index: number): void {
  activeIndex.value = index
  emit('itemClick', {
    label: normalized.value.xAxis[index] ?? '',
    revenue: revenue.value[index] ?? 0,
    cost: cost.value[index] ?? 0,
    profit: profits.value[index] ?? 0,
  })
}
</script>

<template>
  <div class="revenue-cost-trend">
    <div class="widget-heading">
      <h2>{{ title }}</h2>
      <div class="legend">
        <span><i class="dot revenue"></i>{{ normalized.series[0]?.name || '营业收入' }}</span>
        <span><i class="dot cost"></i>{{ normalized.series[1]?.name || '运营成本' }}</span>
        <span class="profit-total">年度毛利润 <b>{{ formatNumber(totalProfit, 0) }}</b></span>
      </div>
    </div>
    <div v-if="loading" class="widget-tip">加载中...</div>
    <div v-else-if="error" class="widget-tip is-error">{{ error }}</div>
    <div v-else-if="normalized.xAxis.length === 0" class="widget-tip">暂无趋势数据</div>
    <div v-else class="chart-wrap" @mouseleave="activeIndex = null">
      <svg :viewBox="`0 0 ${width} ${height}`" preserveAspectRatio="none" role="img" :aria-label="title">
        <defs>
          <linearGradient id="rct-revenue" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#4fc3ff" stop-opacity="0.3" />
            <stop offset="100%" stop-color="#4fc3ff" stop-opacity="0.01" />
          </linearGradient>
          <linearGradient id="rct-cost" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#b39dff" stop-opacity="0.16" />
            <stop offset="100%" stop-color="#b39dff" stop-opacity="0.01" />
          </linearGradient>
          <linearGradient id="rct-profit" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#63e6be" stop-opacity="0.36" />
            <stop offset="100%" stop-color="#63e6be" stop-opacity="0.08" />
          </linearGradient>
        </defs>

        <line v-for="ratio in gridRows" :key="ratio" :x1="pad.left" :x2="width - pad.right"
          :y1="pad.top + plotHeight * ratio" :y2="pad.top + plotHeight * ratio" class="grid-line" />

        <path :d="revenueArea" fill="url(#rct-revenue)" />
        <path :d="costArea" fill="url(#rct-cost)" />
        <path v-if="showProfitBand" :d="profitBand" fill="url(#rct-profit)" class="profit-band" />
        <path :d="revenueLine" fill="none" stroke="#4fc3ff" stroke-width="2.4" class="line" />
        <path :d="costLine" fill="none" stroke="#b39dff" stroke-width="2" stroke-dasharray="6 3" class="line" />

        <g v-if="showPoint">
          <circle v-for="(p, i) in revenuePoints" :key="`r-${i}`" :cx="p.x" :cy="p.y"
            :r="activeIndex === i ? 5 : 2.8" :fill="activeIndex === i ? '#fff' : '#4fc3ff'"
            stroke="#4fc3ff" stroke-width="1.6" />
          <circle v-for="(p, i) in costPoints" :key="`c-${i}`" :cx="p.x" :cy="p.y"
            :r="activeIndex === i ? 4.4 : 2.4" :fill="activeIndex === i ? '#fff' : '#b39dff'"
            stroke="#b39dff" stroke-width="1.4" />
        </g>

        <line v-if="activeIndex !== null" :x1="xPositions[activeIndex]" :x2="xPositions[activeIndex]"
          :y1="pad.top" :y2="baselineY" class="active-guide" />

        <text v-for="(label, i) in normalized.xAxis" :key="label" :x="xPositions[i]" :y="height - 5"
          text-anchor="middle" class="axis-label">{{ label }}</text>

        <rect v-for="(_, i) in normalized.xAxis" :key="`hit-${i}`"
          :x="(xPositions[i] ?? 0) - plotWidth / Math.max(2, normalized.xAxis.length * 2)"
          :y="0" :width="plotWidth / Math.max(1, normalized.xAxis.length - 1)" :height="height"
          fill="transparent" class="hit-area" @mouseenter="activeIndex = i" @click.stop="pick(i)" />
      </svg>

      <div v-if="activeIndex !== null" class="hover-card">
        <div class="hover-title">{{ normalized.xAxis[activeIndex] }}</div>
        <div class="hover-row"><i class="revenue"></i>收入 <b>{{ formatNumber(revenue[activeIndex] ?? 0, 0) }}</b></div>
        <div class="hover-row"><i class="cost"></i>成本 <b>{{ formatNumber(cost[activeIndex] ?? 0, 0) }}</b></div>
        <div class="hover-row profit"><i></i>利润 <b>{{ formatNumber(profits[activeIndex] ?? 0, 0) }}</b></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.revenue-cost-trend {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: 12px 14px;
  box-sizing: border-box;
}

.widget-heading {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  gap: 6px 12px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.widget-heading h2 {
  margin: 0;
  color: #dceeff;
  font-size: 15px;
  font-weight: 500;
}

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  color: #8ba6bf;
  font-size: 11px;
}

.legend span {
  display: inline-flex;
  gap: 5px;
  align-items: center;
}

.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.dot.revenue {
  background: #4fc3ff;
}

.dot.cost {
  background: #b39dff;
}

.profit-total {
  padding-left: 10px;
  border-left: 1px solid rgb(96 176 255 / 20%);
}

.profit-total b {
  color: #63e6be;
  font-weight: 700;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
}

.chart-wrap {
  position: relative;
  flex: 1;
  min-height: 0;
}

.chart-wrap svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.grid-line {
  stroke: rgb(96 176 255 / 12%);
  stroke-dasharray: 3 5;
}

.active-guide {
  stroke: rgb(111 198 255 / 55%);
  stroke-dasharray: 4 4;
}

.axis-label {
  fill: #7896b2;
  font-size: 10px;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
}

.hit-area {
  cursor: pointer;
}

.hover-card {
  position: absolute;
  top: 4px;
  right: 4px;
  z-index: 2;
  min-width: 118px;
  padding: 7px 10px;
  pointer-events: none;
  background: rgb(10 24 43 / 92%);
  border: 1px solid rgb(96 176 255 / 32%);
  border-radius: 5px;
  box-shadow: 0 6px 18px rgb(0 0 0 / 40%);
}

.hover-title {
  margin-bottom: 4px;
  color: #dceeff;
  font-size: 12px;
  font-weight: 600;
}

.hover-row {
  display: flex;
  gap: 6px;
  align-items: center;
  color: #8ba6bf;
  font-size: 11px;
  line-height: 1.7;
}

.hover-row i {
  width: 6px;
  height: 6px;
  background: #63e6be;
  border-radius: 50%;
}

.hover-row i.revenue {
  background: #4fc3ff;
}

.hover-row i.cost {
  background: #b39dff;
}

.hover-row b {
  margin-left: auto;
  color: #e8f5ff;
}

.hover-row.profit b {
  color: #63e6be;
}

.widget-tip {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  color: #8299ae;
  font-size: 13px;
}

.widget-tip.is-error {
  color: #ff8f8f;
}
</style>
