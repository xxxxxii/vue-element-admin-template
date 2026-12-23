<script lang="ts">
import type { ComponentOption } from '../component-options'

export default {
  label: '目标完成率进度轨',
  options: [
    { key: 'showBaseline', label: '显示年度基准线', type: 'switch', defaultValue: true },
    {
      key: 'warningThreshold',
      label: '预警阈值（%）',
      type: 'number',
      defaultValue: 70,
      min: 30,
      max: 95,
      step: 5,
    },
  ] satisfies ComponentOption[],
}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ScreenComponentOptions, ScreenDataSource } from '../types'
import { useDataSource } from '../presets/useDataSource'
import { formatNumber, normalizeSeries, type SeriesData } from './detail-utils'

const props = withDefaults(
  defineProps<{
    title?: string
    dataSource?: ScreenDataSource | null
    options?: ScreenComponentOptions | null
  }>(),
  { title: '目标完成率对比' },
)

const emit = defineEmits<{ itemClick: [item: { label: string; current: number; goal: number; rate: number }] }>()

const defaultData: SeriesData = {
  xAxis: ['年度营收', '客户增长', '项目交付', '回款率'],
  series: [
    { name: '当前完成率', data: [78, 64, 92, 51] },
    { name: '年度目标', data: [100, 100, 100, 100] },
  ],
}

const { data, loading, error } = useDataSource<unknown>(props, defaultData)
const normalized = computed(() => normalizeSeries(data.value, defaultData))
const showBaseline = computed(() => props.options?.showBaseline !== false)
const warningThreshold = computed(() => {
  const value = Number(props.options?.warningThreshold ?? 70)
  return Number.isFinite(value) ? Math.min(95, Math.max(30, value)) : 70
})
const activeIndex = ref<number | null>(null)

const current = computed(() => normalized.value.series[0]?.data ?? [])
const goal = computed(() => normalized.value.series[1]?.data ?? [])

const rows = computed(() =>
  normalized.value.xAxis.map((label, index) => {
    const value = current.value[index] ?? 0
    const target = goal.value[index] ?? 100
    const rate = target > 0 ? Math.min(100, (value / target) * 100) : 0
    const warning = rate < warningThreshold.value
    return {
      index,
      label,
      value,
      target,
      rate,
      warning,
      reached: rate >= 100,
    }
  }),
)

const overall = computed(() => {
  if (rows.value.length === 0) return 0
  return rows.value.reduce((sum, row) => sum + row.rate, 0) / rows.value.length
})

function pick(index: number): void {
  const row = rows.value[index]
  if (!row) return
  activeIndex.value = index
  emit('itemClick', { label: row.label, current: row.value, goal: row.target, rate: row.rate })
}
</script>

<template>
  <div class="target-achievement-gauge">
    <div class="widget-heading">
      <h2>{{ title }}</h2>
      <span class="overall-tag">平均完成率 <b>{{ formatNumber(overall) }}%</b></span>
    </div>
    <div v-if="loading" class="widget-tip">加载中...</div>
    <div v-else-if="error" class="widget-tip is-error">{{ error }}</div>
    <div v-else-if="rows.length === 0" class="widget-tip">暂无目标数据</div>
    <div v-else class="gauge-list">
      <button
        v-for="row in rows"
        :key="row.index"
        type="button"
        class="gauge-row"
        :class="{ 'is-warning': row.warning, 'is-active': activeIndex === row.index }"
        @mouseenter="activeIndex = row.index"
        @mouseleave="activeIndex = null"
        @click.stop="pick(row.index)"
      >
        <div class="gauge-head">
          <span class="gauge-name">{{ row.label }}</span>
          <span class="gauge-status">{{ row.reached ? '已达标' : row.warning ? '需预警' : '稳步推进' }}</span>
        </div>
        <div class="gauge-track">
          <span class="gauge-fill" :style="{ width: `${row.rate}%` }"></span>
          <span v-if="showBaseline" class="baseline-mark" title="年度目标 100%"></span>
        </div>
        <div class="gauge-foot">
          <span>目标 {{ row.target }}%</span>
          <strong>{{ formatNumber(row.rate, 0) }}%</strong>
        </div>
      </button>
    </div>
  </div>
</template>

<style scoped>
.target-achievement-gauge {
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
  margin-bottom: 10px;
}

.widget-heading h2 {
  margin: 0;
  color: #dceeff;
  font-size: 15px;
  font-weight: 500;
}

.overall-tag {
  color: #8299ae;
  font-size: 11px;
}

.overall-tag b {
  color: #4fc3ff;
  font-size: 14px;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
}

.gauge-list {
  display: grid;
  flex: 1;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  min-height: 0;
}

.gauge-row {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 7px;
  padding: 10px 12px;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  background: linear-gradient(135deg, rgb(29 61 91 / 52%), rgb(12 29 49 / 38%));
  border: 1px solid rgb(100 181 229 / 12%);
  border-radius: 5px;
  transition: border-color 0.2s ease, background 0.2s ease, transform 0.2s ease;
}

.gauge-row:hover,
.gauge-row.is-active {
  background: linear-gradient(135deg, rgb(42 88 130 / 60%), rgb(16 35 58 / 46%));
  border-color: rgb(96 176 255 / 42%);
  transform: translateY(-2px);
}

.gauge-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.gauge-name {
  color: #dceeff;
  font-size: 13px;
  font-weight: 600;
}

.gauge-status {
  padding: 1px 6px;
  color: #63e6be;
  font-size: 10px;
  background: rgb(99 230 190 / 10%);
  border: 1px solid rgb(99 230 190 / 25%);
  border-radius: 3px;
}

.is-warning .gauge-status {
  color: #ff9b9b;
  background: rgb(245 108 108 / 12%);
  border-color: rgb(245 108 108 / 30%);
}

.gauge-track {
  position: relative;
  height: 10px;
  overflow: hidden;
  background: rgb(42 58 94 / 62%);
  border-radius: 5px;
}

.gauge-fill {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, rgb(79 195 255 / 55%), #4fc3ff);
  border-radius: 5px;
  box-shadow: 0 0 10px rgb(79 195 255 / 35%);
  transition: width 0.35s ease;
}

.is-warning .gauge-fill {
  background: linear-gradient(90deg, rgb(255 143 143 / 55%), #ff8f8f);
  box-shadow: 0 0 10px rgb(255 143 143 / 30%);
}

.baseline-mark {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 2px;
  background: #ffc86b;
  box-shadow: 0 0 6px #ffc86b;
}

.gauge-foot {
  display: flex;
  justify-content: space-between;
  color: #7793ad;
  font-size: 10px;
}

.gauge-foot strong {
  color: #e8f5ff;
  font-size: 13px;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
}

.is-warning .gauge-foot strong {
  color: #ff9b9b;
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
  .gauge-row,
  .gauge-fill {
    transition: none;
  }
}
</style>
