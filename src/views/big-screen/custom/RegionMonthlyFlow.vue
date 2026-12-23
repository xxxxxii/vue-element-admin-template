<script lang="ts">
import type { ComponentOption } from '../component-options'

export default {
  label: '区域收入回款',
  options: [
    { key: 'showGap', label: '显示回款缺口', type: 'switch', defaultValue: true },
    { key: 'showValue', label: '显示柱顶数值', type: 'switch', defaultValue: false },
  ] satisfies ComponentOption[],
}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ScreenComponentOptions, ScreenDataSource } from '../types'
import { useDataSource } from '../presets/useDataSource'
import {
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
  { title: '区域月度收入趋势' },
)

const emit = defineEmits<{ itemClick: [item: { label: string; income: number; collected: number; gap: number }] }>()

const defaultData: SeriesData = {
  xAxis: ['7月', '8月', '9月', '10月', '11月', '12月'],
  series: [
    { name: '区域收入', data: [168, 182, 176, 205, 198, 236] },
    { name: '实际回款', data: [142, 155, 161, 178, 172, 204] },
  ],
}

const { data, loading, error } = useDataSource<unknown>(props, defaultData)
const normalized = computed(() => normalizeSeries(data.value, defaultData))
const showGap = computed(() => props.options?.showGap !== false)
const showValue = computed(() => props.options?.showValue === true)
const activeIndex = ref<number | null>(null)

const width = 600
const height = 226
const pad = { left: 18, right: 18, top: 26, bottom: 28 }
const plotWidth = width - pad.left - pad.right
const plotHeight = height - pad.top - pad.bottom
const baselineY = pad.top + plotHeight

const maxValue = computed(() => Math.max(1, ...normalized.value.series.flatMap((s) => s.data)) * 1.12)
const slotWidth = computed(() => plotWidth / Math.max(1, normalized.value.xAxis.length))
const barWidth = computed(() => Math.min(30, slotWidth.value * 0.42))

const income = computed(() => normalized.value.series[0]?.data ?? [])
const collected = computed(() => normalized.value.series[1]?.data ?? [])

const bars = computed(() =>
  normalized.value.xAxis.map((label, index) => {
    const value = income.value[index] ?? 0
    const h = (value / maxValue.value) * plotHeight
    return {
      label,
      value,
      x: pad.left + slotWidth.value * index + (slotWidth.value - barWidth.value) / 2,
      y: baselineY - h,
      height: h,
      cx: pad.left + slotWidth.value * (index + 0.5),
      collected: collected.value[index] ?? 0,
      gap: Math.max(0, value - (collected.value[index] ?? 0)),
    }
  }),
)

const linePoints = computed<Point[]>(() =>
  bars.value.map((bar) => ({
    x: bar.cx,
    y: baselineY - (bar.collected / maxValue.value) * plotHeight,
  })),
)

const linePath = computed(() =>
  linePoints.value.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' '),
)

const gridRows = [0, 0.25, 0.5, 0.75, 1]

function pick(index: number): void {
  const bar = bars.value[index]
  if (!bar) return
  activeIndex.value = index
  emit('itemClick', {
    label: bar.label,
    income: bar.value,
    collected: bar.collected,
    gap: bar.gap,
  })
}
</script>

<template>
  <div class="region-monthly-flow">
    <div class="widget-heading">
      <h2>{{ title }}</h2>
      <div class="legend">
        <span><i class="swatch income"></i>{{ normalized.series[0]?.name || '区域收入' }}</span>
        <span><i class="swatch collected"></i>{{ normalized.series[1]?.name || '实际回款' }}</span>
      </div>
    </div>
    <div v-if="loading" class="widget-tip">加载中...</div>
    <div v-else-if="error" class="widget-tip is-error">{{ error }}</div>
    <div v-else-if="bars.length === 0" class="widget-tip">暂无月度数据</div>
    <div v-else class="flow-chart" @mouseleave="activeIndex = null">
      <svg :viewBox="`0 0 ${width} ${height}`" preserveAspectRatio="none" role="img" :aria-label="title">
        <defs>
          <linearGradient id="rmf-bar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#4fc3ff" stop-opacity="0.92" />
            <stop offset="100%" stop-color="#1c5f9e" stop-opacity="0.28" />
          </linearGradient>
          <linearGradient id="rmf-bar-active" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#79dbff" />
            <stop offset="100%" stop-color="#2b8fd4" stop-opacity="0.5" />
          </linearGradient>
        </defs>

        <line v-for="ratio in gridRows" :key="ratio" :x1="pad.left" :x2="width - pad.right"
          :y1="pad.top + plotHeight * ratio" :y2="pad.top + plotHeight * ratio" class="grid-line" />

        <g v-for="(bar, index) in bars" :key="bar.label">
          <rect
            :x="bar.x"
            :y="bar.y"
            :width="barWidth"
            :height="Math.max(0, bar.height)"
            rx="3"
            :fill="activeIndex === index ? 'url(#rmf-bar-active)' : 'url(#rmf-bar)'"
            class="bar"
          />
          <text v-if="showValue" :x="bar.cx" :y="bar.y - 8" text-anchor="middle" class="value-text">
            {{ formatNumber(bar.value, 0) }}
          </text>
          <text v-if="showGap && bar.gap > 0" :x="bar.cx" :y="baselineY + 12" text-anchor="middle" class="gap-text">
            -{{ formatNumber(bar.gap, 0) }}
          </text>
          <text :x="bar.cx" :y="height - 5" text-anchor="middle" class="axis-label">{{ bar.label }}</text>
        </g>

        <path :d="linePath" fill="none" stroke="#63e6be" stroke-width="2.4" class="flow-line" />
        <circle
          v-for="(p, index) in linePoints"
          :key="`pt-${index}`"
          :cx="p.x"
          :cy="p.y"
          :r="activeIndex === index ? 5 : 3.4"
          :fill="activeIndex === index ? '#ffffff' : '#63e6be'"
          stroke="#63e6be"
          stroke-width="2"
          class="flow-dot"
        />

        <rect
          v-for="(bar, index) in bars"
          :key="`hit-${index}`"
          :x="pad.left + slotWidth * index"
          :y="0"
          :width="slotWidth"
          :height="height"
          fill="transparent"
          class="hit-area"
          @mouseenter="activeIndex = index"
          @click.stop="pick(index)"
        />
      </svg>

      <div v-if="activeIndex !== null" class="flow-tip">
        <strong>{{ bars[activeIndex]?.label }}</strong>
        <span>收入 <b>{{ formatNumber(bars[activeIndex]?.value ?? 0, 0) }}</b></span>
        <span>回款 <b class="green">{{ formatNumber(bars[activeIndex]?.collected ?? 0, 0) }}</b></span>
        <span v-if="showGap && (bars[activeIndex]?.gap ?? 0) > 0" class="red">
          缺口 {{ formatNumber(bars[activeIndex]?.gap ?? 0, 0) }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.region-monthly-flow {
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
  gap: 6px 14px;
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
  gap: 14px;
  color: #8ba6bf;
  font-size: 11px;
}

.legend span {
  display: inline-flex;
  gap: 5px;
  align-items: center;
}

.swatch {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 2px;
}

.swatch.income {
  background: linear-gradient(180deg, #4fc3ff, #1c5f9e);
}

.swatch.collected {
  background: #63e6be;
  box-shadow: 0 0 8px #63e6be;
}

.flow-chart {
  position: relative;
  flex: 1;
  min-height: 0;
}

.flow-chart svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.grid-line {
  stroke: rgb(96 176 255 / 12%);
  stroke-dasharray: 3 5;
}

.bar {
  transition: fill 0.2s ease;
}

.flow-line {
  filter: drop-shadow(0 0 4px rgb(99 230 190 / 50%));
}

.value-text,
.axis-label {
  fill: #7896b2;
  font-size: 11px;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
}

.value-text {
  fill: #9ed8ff;
}

.gap-text {
  fill: #ff9b9b;
  font-size: 10px;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
}

.hit-area {
  cursor: pointer;
}

.flow-tip {
  position: absolute;
  top: 4px;
  right: 6px;
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 6px 10px;
  pointer-events: none;
  color: #8ba6bf;
  font-size: 11px;
  background: rgb(10 24 43 / 92%);
  border: 1px solid rgb(96 176 255 / 32%);
  border-radius: 5px;
  box-shadow: 0 6px 18px rgb(0 0 0 / 40%);
}

.flow-tip strong {
  color: #dceeff;
}

.flow-tip b {
  color: #7dd3ff;
}

.flow-tip .green {
  color: #63e6be;
}

.flow-tip .red {
  color: #ff8f8f;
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
