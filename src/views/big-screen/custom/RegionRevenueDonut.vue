<script lang="ts">
import type { ComponentOption } from '../component-options'

export default {
  label: '区域收入环形占比',
  options: [
    { key: 'showCenter', label: '显示中心总额', type: 'switch', defaultValue: true },
    { key: 'showPercent', label: '显示占比', type: 'switch', defaultValue: true },
    {
      key: 'donutWidth',
      label: '圆环宽度（px）',
      type: 'number',
      defaultValue: 20,
      min: 10,
      max: 34,
      step: 2,
    },
  ] satisfies ComponentOption[],
}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ScreenComponentOptions, ScreenDataSource } from '../types'
import { useDataSource } from '../presets/useDataSource'
import {
  DETAIL_PALETTE,
  describeArc,
  formatNumber,
  getItemName,
  normalizeItems,
  type ItemsData,
} from './detail-utils'

const props = withDefaults(
  defineProps<{
    title?: string
    dataSource?: ScreenDataSource | null
    options?: ScreenComponentOptions | null
  }>(),
  { title: '业务收入来源' },
)

const emit = defineEmits<{ itemClick: [item: { name: string; value: number; percent: number }] }>()

const defaultData: ItemsData = {
  items: [
    { name: '智慧园区', value: 42, color: '#4fc3ff' },
    { name: '数据服务', value: 27, color: '#63e6be' },
    { name: '运维服务', value: 18, color: '#b39dff' },
    { name: '其他业务', value: 13, color: '#ffc86b' },
  ],
}

const { data, loading, error } = useDataSource<unknown>(props, defaultData)
const items = computed(() => normalizeItems(data.value, defaultData).items)
const showCenter = computed(() => props.options?.showCenter !== false)
const showPercent = computed(() => props.options?.showPercent !== false)
const donutWidth = computed(() => {
  const value = Number(props.options?.donutWidth ?? 20)
  return Number.isFinite(value) ? Math.min(34, Math.max(10, value)) : 20
})
const activeIndex = ref<number | null>(null)

const total = computed(() => items.value.reduce((sum, item) => sum + Math.max(0, item.value), 0))
const radius = 54
const center = 72

const segments = computed(() => {
  let cursor = 0
  return items.value.map((item, index) => {
    const value = Math.max(0, item.value)
    const percent = total.value > 0 ? (value / total.value) * 100 : 0
    const start = cursor * 3.6
    cursor += percent / 100
    const end = cursor * 3.6 - (percent > 0 ? 1.2 : 0)
    return {
      index,
      name: getItemName(item, `业务 ${index + 1}`),
      value,
      percent,
      color: item.color || DETAIL_PALETTE[index % DETAIL_PALETTE.length],
      path: percent > 0 ? describeArc(center, center, radius, start, Math.max(start + 0.5, end)) : '',
    }
  })
})

function pick(index: number): void {
  const seg = segments.value[index]
  if (!seg) return
  emit('itemClick', { name: seg.name, value: seg.value, percent: seg.percent })
}
</script>

<template>
  <div class="region-revenue-donut">
    <div class="widget-heading">
      <h2>{{ title }}</h2>
      <span>{{ items.length }} 项业务</span>
    </div>
    <div v-if="loading" class="widget-tip">加载中...</div>
    <div v-else-if="error" class="widget-tip is-error">{{ error }}</div>
    <div v-else-if="segments.length === 0" class="widget-tip">暂无占比数据</div>
    <div v-else class="donut-body">
      <div class="donut-chart">
        <svg viewBox="0 0 144 144" role="img" :aria-label="title">
          <defs>
            <filter id="rrd-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="2.4" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>
          <circle :cx="center" :cy="center" :r="radius" fill="none" stroke="rgb(42 58 94 / 55%)" :stroke-width="donutWidth" />
          <path
            v-for="seg in segments"
            :key="seg.index"
            :d="seg.path"
            fill="none"
            :stroke="seg.color"
            :stroke-width="activeIndex === seg.index ? donutWidth + 4 : donutWidth"
            stroke-linecap="butt"
            :opacity="activeIndex !== null && activeIndex !== seg.index ? 0.38 : 1"
            filter="url(#rrd-glow)"
            class="arc"
            @mouseenter="activeIndex = seg.index"
            @mouseleave="activeIndex = null"
            @click.stop="pick(seg.index)"
          />
        </svg>
        <div v-if="showCenter" class="donut-center">
          <strong>{{ formatNumber(activeIndex === null ? total : segments[activeIndex]?.value ?? 0, 0) }}</strong>
          <small>{{ activeIndex === null ? '收入总计' : segments[activeIndex]?.name }}</small>
        </div>
      </div>
      <div class="donut-legend">
        <button
          v-for="seg in segments"
          :key="seg.index"
          type="button"
          class="legend-row"
          :class="{ 'is-active': activeIndex === seg.index }"
          @mouseenter="activeIndex = seg.index"
          @mouseleave="activeIndex = null"
          @click.stop="pick(seg.index)"
        >
          <i :style="{ background: seg.color, boxShadow: `0 0 8px ${seg.color}` }"></i>
          <span class="legend-name">{{ seg.name }}</span>
          <span class="legend-value">{{ formatNumber(seg.value, 0) }}</span>
          <span v-if="showPercent" class="legend-percent">{{ seg.percent.toFixed(1) }}%</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.region-revenue-donut {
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

.widget-heading > span {
  color: #6689a8;
  font-size: 11px;
}

.donut-body {
  display: flex;
  flex: 1;
  gap: 12px;
  align-items: center;
  min-height: 0;
}

.donut-chart {
  position: relative;
  flex: none;
  width: 44%;
  max-width: 168px;
  aspect-ratio: 1;
}

.donut-chart svg {
  display: block;
  width: 100%;
  height: 100%;
}

.arc {
  cursor: pointer;
  transition: stroke-width 0.25s ease, opacity 0.25s ease;
}

.donut-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.donut-center strong {
  color: #eaf6ff;
  font-size: clamp(18px, 1.6vw, 26px);
  font-weight: 700;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
}

.donut-center small {
  max-width: 74px;
  overflow: hidden;
  color: #7f9bb6;
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.donut-legend {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.legend-row {
  display: flex;
  gap: 8px;
  align-items: center;
  width: 100%;
  padding: 5px 7px;
  color: inherit;
  font: inherit;
  cursor: pointer;
  background: rgb(29 61 91 / 28%);
  border: 1px solid transparent;
  border-radius: 4px;
  transition: background 0.2s ease, border-color 0.2s ease;
}

.legend-row:hover,
.legend-row.is-active {
  background: rgb(45 92 136 / 42%);
  border-color: rgb(96 176 255 / 30%);
}

.legend-row i {
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: 2px;
}

.legend-name {
  flex: 1;
  overflow: hidden;
  color: #c6d8ea;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.legend-value {
  flex: none;
  color: #e4f2ff;
  font-size: 12px;
  font-weight: 600;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
}

.legend-percent {
  flex: none;
  width: 44px;
  color: #6fd4ff;
  font-size: 11px;
  text-align: right;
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
  .arc,
  .legend-row {
    transition: none;
  }
}
</style>
