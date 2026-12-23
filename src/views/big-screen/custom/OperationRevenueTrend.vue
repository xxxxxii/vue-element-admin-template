<script lang="ts">
import type { ComponentOption } from '../component-options'

export default {
  label: '经营双线趋势',
  options: [
    { key: 'showArea', label: '面积填充', type: 'switch', defaultValue: true },
    { key: 'showValue', label: '显示节点数值', type: 'switch', defaultValue: false },
    { key: 'showGrid', label: '显示网格线', type: 'switch', defaultValue: true },
  ] satisfies ComponentOption[],
}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ScreenComponentOptions, ScreenDataSource } from '../types'
import { useDataSource } from '../presets/useDataSource'
import {
  DETAIL_PALETTE,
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
  { title: '近半年收入与利润' },
)

const emit = defineEmits<{ itemClick: [item: { label: string; values: number[] }] }>()

const defaultData: SeriesData = {
  xAxis: ['7月', '8月', '9月', '10月', '11月', '12月'],
  series: [
    { name: '营业收入', data: [1320, 1450, 1200, 980, 860, 1286] },
    { name: '净利润', data: [286, 318, 264, 216, 192, 326] },
  ],
}

const { data, loading, error } = useDataSource<unknown>(props, defaultData)
const normalized = computed(() => normalizeSeries(data.value, defaultData))
const showArea = computed(() => props.options?.showArea !== false)
const showValue = computed(() => props.options?.showValue === true)
const showGrid = computed(() => props.options?.showGrid !== false)
const activeIndex = ref<number | null>(null)

const width = 600
const height = 226
const pad = { left: 16, right: 16, top: 22, bottom: 28 }
const plotWidth = width - pad.left - pad.right
const plotHeight = height - pad.top - pad.bottom
const baselineY = pad.top + plotHeight

const xPositions = computed(() => {
  const count = normalized.value.xAxis.length
  if (count <= 1) return [pad.left + plotWidth / 2]
  return Array.from({ length: count }, (_, i) => pad.left + (i / (count - 1)) * plotWidth)
})

/** 各系列独立归一化，避免量级差异导致小数值曲线贴底 */
const renderedSeries = computed(() =>
  normalized.value.series.map((series, index) => {
    const max = Math.max(1, ...series.data)
    const color = DETAIL_PALETTE[index % DETAIL_PALETTE.length]
    const points: Point[] = series.data.map((value, i) => ({
      x: xPositions.value[i] ?? pad.left,
      y: pad.top + plotHeight - (value / max) * (plotHeight - 10),
    }))
    return {
      name: series.name,
      color,
      data: series.data,
      points,
      line: buildSmoothPath(points),
      area: buildAreaPath(points, baselineY),
      max,
    }
  }),
)

const gridRows = [0, 0.25, 0.5, 0.75, 1]

function selectPoint(index: number): void {
  activeIndex.value = index
  const label = normalized.value.xAxis[index] ?? ''
  emit('itemClick', {
    label,
    values: normalized.value.series.map((s) => s.data[index] ?? 0),
  })
}
</script>

<template>
  <div class="operation-revenue-trend">
    <div class="widget-heading">
      <h2>{{ title }}</h2>
      <div class="legend">
        <span v-for="(s, i) in renderedSeries" :key="s.name" class="legend-item">
          <i :style="{ background: s.color, boxShadow: `0 0 8px ${s.color}` }"></i>{{ s.name }}
          <small>峰值 {{ formatNumber(s.max, 0) }}</small>
        </span>
      </div>
    </div>
    <div v-if="loading" class="widget-tip">加载中...</div>
    <div v-else-if="error" class="widget-tip is-error">{{ error }}</div>
    <div v-else-if="normalized.xAxis.length === 0" class="widget-tip">暂无趋势数据</div>
    <div v-else class="chart-wrap">
      <svg :viewBox="`0 0 ${width} ${height}`" preserveAspectRatio="none" class="trend-svg" role="img" :aria-label="title">
        <defs>
          <linearGradient v-for="(s, i) in renderedSeries" :id="`ort-area-${i}`" :key="`grad-${i}`" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" :stop-color="s.color" stop-opacity="0.32" />
            <stop offset="100%" :stop-color="s.color" stop-opacity="0.01" />
          </linearGradient>
          <filter id="ort-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        <g v-if="showGrid" class="grid-lines">
          <line
            v-for="ratio in gridRows"
            :key="ratio"
            :x1="pad.left"
            :x2="width - pad.right"
            :y1="pad.top + plotHeight * ratio"
            :y2="pad.top + plotHeight * ratio"
          />
        </g>

        <g v-for="(s, i) in renderedSeries" :key="s.name">
          <path v-if="showArea" :d="s.area" :fill="`url(#ort-area-${i})`" class="area-path" />
          <path :d="s.line" fill="none" :stroke="s.color" stroke-width="2.4" filter="url(#ort-glow)" class="line-path" />
          <g v-if="showValue">
            <text
              v-for="(p, idx) in s.points"
              :key="idx"
              :x="p.x"
              :y="p.y - 10"
              :fill="s.color"
              text-anchor="middle"
              class="point-value"
            >
              {{ formatNumber(s.data[idx] ?? 0, 0) }}
            </text>
          </g>
          <circle
            v-for="(p, idx) in s.points"
            :key="`dot-${idx}`"
            :cx="p.x"
            :cy="p.y"
            :r="activeIndex === idx ? 5 : 3"
            :fill="activeIndex === idx ? '#ffffff' : s.color"
            :stroke="s.color"
            stroke-width="2"
            class="dot"
          />
        </g>

        <line
          v-if="activeIndex !== null"
          :x1="xPositions[activeIndex]"
          :x2="xPositions[activeIndex]"
          :y1="pad.top"
          :y2="baselineY"
          class="active-guide"
        />

        <text
          v-for="(label, idx) in normalized.xAxis"
          :key="label"
          :x="xPositions[idx]"
          :y="height - 6"
          text-anchor="middle"
          class="axis-label"
        >
          {{ label }}
        </text>

        <rect
          v-for="(_, idx) in normalized.xAxis"
          :key="`hit-${idx}`"
          :x="(xPositions[idx] ?? 0) - plotWidth / Math.max(2, normalized.xAxis.length * 2)"
          :y="0"
          :width="plotWidth / Math.max(1, normalized.xAxis.length - 1)"
          :height="height"
          fill="transparent"
          class="hit-area"
          @mouseenter="activeIndex = idx"
          @mouseleave="activeIndex = null"
          @click.stop="selectPoint(idx)"
        />
      </svg>

      <div v-if="activeIndex !== null" class="hover-card" :style="{ left: `${((xPositions[activeIndex] ?? 0) / width) * 100}%` }">
        <div class="hover-title">{{ normalized.xAxis[activeIndex] }}</div>
        <div v-for="(s, i) in renderedSeries" :key="s.name" class="hover-row">
          <i :style="{ background: s.color }"></i>
          <span>{{ s.name }}</span>
          <b>{{ formatNumber(s.data[activeIndex] ?? 0) }}</b>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.operation-revenue-trend {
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
  gap: 8px 14px;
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
}

.legend-item {
  display: inline-flex;
  gap: 5px;
  align-items: center;
  color: #9db7ce;
  font-size: 11px;
}

.legend-item i {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.legend-item small {
  color: #6689a8;
  font-size: 10px;
}

.chart-wrap {
  position: relative;
  flex: 1;
  min-height: 0;
}

.trend-svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.grid-lines line {
  stroke: rgb(96 176 255 / 12%);
  stroke-dasharray: 3 5;
}

.line-path,
.area-path {
  transition: d 0.35s ease;
}

.dot {
  transition: r 0.2s ease;
}

.axis-label,
.point-value {
  fill: #7896b2;
  font-size: 11px;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
}

.point-value {
  font-weight: 600;
}

.active-guide {
  stroke: rgb(111 198 255 / 55%);
  stroke-dasharray: 4 4;
}

.hit-area {
  cursor: pointer;
}

.hover-card {
  position: absolute;
  top: 6px;
  z-index: 2;
  min-width: 128px;
  padding: 8px 10px;
  pointer-events: none;
  background: rgb(10 24 43 / 92%);
  border: 1px solid rgb(96 176 255 / 35%);
  border-radius: 6px;
  box-shadow: 0 8px 24px rgb(0 0 0 / 45%);
  transform: translateX(-50%);
  backdrop-filter: blur(6px);
}

.hover-title {
  margin-bottom: 5px;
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
  border-radius: 50%;
}

.hover-row b {
  margin-left: auto;
  color: #e8f5ff;
  font-weight: 600;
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

@media (prefers-reduced-motion: reduce) {
  .line-path,
  .area-path,
  .dot {
    transition: none;
  }
}
</style>
