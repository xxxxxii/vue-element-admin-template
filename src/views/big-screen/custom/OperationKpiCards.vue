<script lang="ts">
import type { ComponentOption } from '../component-options'

export default {
  label: '运营核心指标',
  options: [
    { key: 'showTrend', label: '显示环比趋势', type: 'switch', defaultValue: true },
  ] satisfies ComponentOption[],
}
</script>

<script setup lang="ts">
import { computed, inject } from 'vue'
import { screenQueryKey } from '../context'
import type { ScreenComponentOptions, ScreenDataSource } from '../types'
import { useDataSource } from '../presets/useDataSource'

interface MetricItem {
  label: string
  value: number
  unit?: string
  trend?: number
  color?: string
}

interface MetricData {
  items?: MetricItem[]
}

const props = withDefaults(
  defineProps<{
    title?: string
    dataSource?: ScreenDataSource | null
    options?: ScreenComponentOptions | null
  }>(),
  {
    title: '核心经营指标',
  },
)

const defaultData: MetricData = {
  items: [
    { label: '营业收入', value: 1286.4, unit: '万元', trend: 12.6, color: '#4fc3ff' },
    { label: '订单总量', value: 8642, unit: '单', trend: 8.3, color: '#63e6be' },
    { label: '平均客单价', value: 1488.5, unit: '元', trend: 3.9, color: '#b39dff' },
    { label: '综合毛利率', value: 36.8, unit: '%', trend: -1.2, color: '#ffc86b' },
  ],
}

const screenQuery = inject(screenQueryKey, null)
const region = computed(() => screenQuery?.value.region || screenQuery?.value.name || '全国')
const { data, loading, error } = useDataSource<MetricData>(props, defaultData)
const items = computed(() => data.value?.items ?? defaultData.items ?? [])
const showTrend = computed(() => props.options?.showTrend !== false)

function formatValue(value: number): string {
  return value.toLocaleString('zh-CN', { maximumFractionDigits: 1 })
}
</script>

<template>
  <div class="operation-kpi-cards">
    <div class="widget-heading">
      <h2>{{ title }}</h2>
      <span>{{ region }}</span>
    </div>
    <div v-if="loading" class="widget-tip">加载中...</div>
    <div v-else-if="error" class="widget-tip is-error">{{ error }}</div>
    <div v-else class="metric-grid">
      <article v-for="item in items" :key="item.label" class="metric-card" :style="{ '--metric-color': item.color || '#4fc3ff' }">
        <span class="metric-label">{{ item.label }}</span>
        <div class="metric-value">
          {{ formatValue(item.value) }}<small>{{ item.unit || '' }}</small>
        </div>
        <div v-if="showTrend && typeof item.trend === 'number'" class="metric-trend" :class="item.trend >= 0 ? 'is-up' : 'is-down'">
          <span>{{ item.trend >= 0 ? '↑' : '↓' }} {{ Math.abs(item.trend).toFixed(1) }}%</span>
          <small>较上期</small>
        </div>
      </article>
    </div>
  </div>
</template>

<style scoped>
.operation-kpi-cards {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: 12px;
  box-sizing: border-box;
}

.widget-heading {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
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

.metric-grid {
  display: grid;
  flex: 1;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  min-height: 0;
}

.metric-card {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
  padding: 12px 16px;
  overflow: hidden;
  box-sizing: border-box;
  background: linear-gradient(135deg, rgb(29 61 91 / 68%), rgb(12 29 49 / 55%));
  border: 1px solid rgb(100 181 229 / 12%);
  border-radius: 6px;
}

.metric-card::before {
  position: absolute;
  top: 14px;
  bottom: 14px;
  left: 0;
  width: 2px;
  background: var(--metric-color);
  box-shadow: 0 0 10px var(--metric-color);
  content: '';
}

.metric-label {
  flex: none;
  color: #8ba6bf;
  font-size: 12px;
  line-height: 16px;
}

.metric-value {
  flex: none;
  margin-top: 4px;
  overflow: hidden;
  color: var(--metric-color);
  font-size: clamp(22px, 2vw, 32px);
  font-weight: 600;
  font-family: 'DIN Alternate', 'Helvetica Neue', monospace;
  line-height: 1.25;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.metric-value small {
  margin-left: 5px;
  color: #7391aa;
  font-size: 11px;
  font-weight: 400;
}

.metric-trend {
  display: flex;
  flex: none;
  gap: 6px;
  align-items: center;
  margin-top: 4px;
  font-size: 11px;
  line-height: 16px;
}

.metric-trend small {
  color: #58748e;
}

.is-up {
  color: #63e6be;
}

.is-down {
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
