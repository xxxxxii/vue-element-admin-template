<script lang="ts">
import type { ComponentOption } from '../component-options'

const defaultMapData = `[
  { "name": "北京", "lng": 116.407, "lat": 39.904, "value": 1286 },
  { "name": "上海", "lng": 121.473, "lat": 31.23, "value": 1104 },
  { "name": "广州", "lng": 113.264, "lat": 23.129, "value": 862 },
  { "name": "成都", "lng": 104.066, "lat": 30.572, "value": 735 },
  { "name": "重庆", "lng": 106.551, "lat": 29.563, "value": 618 }
]`

export default {
  label: '地图指标',
  options: [
    { key: 'showTrend', label: '显示环比变化', type: 'switch', defaultValue: true },
    {
      key: 'valueSize',
      label: '数值字号（px）',
      type: 'number',
      defaultValue: 30,
      min: 16,
      max: 56,
      step: 2,
    },
    { key: 'showMarkers', label: '在地图上绘制标记', type: 'switch', defaultValue: true },
    {
      key: 'mapData',
      label: '地图标记数据（JSON）',
      type: 'textarea',
      defaultValue: defaultMapData,
      hint: '数组元素：{ "name": "名称", "lng": 经度, "lat": 纬度, "value": 数值, "color": "#4fd1ff" }',
    },
  ] satisfies ComponentOption[],
}
</script>

<script setup lang="ts">
import { computed, onUnmounted, watch } from 'vue'
import type { ScreenComponentOptions, ScreenDataSource } from '../types'
import { useDataSource } from '../presets/useDataSource'
import { useScreenMapApi, type ScreenMapMarker } from '../map-api'

interface MetricItem {
  label: string
  value: number
  unit?: string
  /** 环比变化百分比，正数上涨、负数下降 */
  trend?: number
}

interface MetricData {
  items?: MetricItem[]
}

const props = defineProps<{
  title?: string
  dataSource?: ScreenDataSource | null
  options?: ScreenComponentOptions | null
}>()

const defaultData: MetricData = {
  items: [
    { label: '今日客流', value: 12860, unit: '人次', trend: 5.2 },
    { label: '在线设备', value: 1024, unit: '台', trend: 1.8 },
    { label: '告警事件', value: 36, unit: '起', trend: -12.5 },
    { label: '平均响应', value: 1.6, unit: '分钟', trend: -3.4 },
  ],
}

const { data, loading, error } = useDataSource<MetricData>(props, defaultData)

const items = computed(() => data.value?.items ?? defaultData.items ?? [])
const showTrend = computed(() => props.options?.showTrend !== false)
const valueSize = computed(() => {
  const size = Number(props.options?.valueSize ?? 30)
  return Number.isFinite(size) ? Math.min(56, Math.max(16, size)) : 30
})

const formatValue = (value: number): string => {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return '--'
  return parsed.toLocaleString('zh-CN', { maximumFractionDigits: 1 })
}

const formatTrend = (trend: number): string => `${Math.abs(trend).toFixed(1)}%`

const mapApi = useScreenMapApi()

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

/** 解析配置的地图标记数据，格式非法或经纬度缺失的条目会被丢弃 */
function parseMapMarkers(raw: unknown): ScreenMapMarker[] {
  const text = typeof raw === 'string' && raw.trim() ? raw : defaultMapData
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return []
  }
  if (!Array.isArray(parsed)) return []

  return parsed.flatMap((item): ScreenMapMarker[] => {
    if (!isRecord(item)) return []
    const lng = Number(item.lng)
    const lat = Number(item.lat)
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) return []
    const color = typeof item.color === 'string' && item.color ? item.color : undefined
    return [
      {
        lng,
        lat,
        name: typeof item.name === 'string' ? item.name : '',
        value:
          typeof item.value === 'string' || typeof item.value === 'number' ? item.value : '',
        ...(color ? { color } : {}),
      },
    ]
  })
}

const mapMarkers = computed(() => parseMapMarkers(props.options?.mapData))
const showMarkers = computed(() => props.options?.showMarkers !== false)

watch(
  [mapMarkers, showMarkers],
  ([markers, visible]) => {
    if (!visible) {
      mapApi.clearMarkers()
      return
    }
    mapApi.setMarkers(markers)
  },
  { immediate: true },
)

onUnmounted(() => {
  mapApi.clearMarkers()
})
</script>

<template>
  <div class="map-metrics">
    <div v-if="loading" class="metrics-tip">加载中...</div>
    <div v-else-if="error" class="metrics-tip is-error">{{ error }}</div>
    <div v-else class="metric-list">
      <div v-for="(item, index) in items" :key="`${item.label}-${index}`" class="metric-card">
        <span class="metric-label">{{ item.label }}</span>
        <span class="metric-value" :style="{ fontSize: `${valueSize}px` }">
          {{ formatValue(item.value) }}<small>{{ item.unit || '' }}</small>
        </span>
        <span
          v-if="showTrend && typeof item.trend === 'number'"
          class="metric-trend"
          :class="item.trend >= 0 ? 'is-up' : 'is-down'"
        >
          {{ item.trend >= 0 ? '▲' : '▼' }} {{ formatTrend(item.trend) }}
        </span>
      </div>
      <div v-if="items.length === 0" class="metrics-tip">暂无指标数据</div>
    </div>
  </div>
</template>

<style scoped>
.map-metrics {
  width: 100%;
}

.metric-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
  width: 100%;
}

.metric-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 14px;
  overflow: hidden;
  background: linear-gradient(160deg, rgb(23 45 78 / 82%), rgb(9 20 36 / 78%));
  border: 1px solid rgb(64 158 255 / 22%);
  border-radius: 8px;
  box-shadow:
    inset 0 0 18px rgb(64 158 255 / 8%),
    0 4px 16px rgb(0 0 0 / 18%);
  backdrop-filter: blur(4px);
}

.metric-card::before {
  position: absolute;
  top: 0;
  left: 14px;
  width: 44px;
  height: 2px;
  background: linear-gradient(90deg, #6cc6ff, transparent);
  content: '';
}

.metric-label {
  color: #9fc0e6;
  font-size: 13px;
  letter-spacing: 0.5px;
}

.metric-value {
  color: #eaf4ff;
  font-weight: 700;
  font-family: 'DIN Alternate', 'Helvetica Neue', monospace;
  line-height: 1.1;
  text-shadow: 0 0 12px rgb(64 158 255 / 35%);
}

.metric-value small {
  margin-left: 3px;
  color: #8fa6c4;
  font-size: 12px;
  font-weight: 400;
}

.metric-trend {
  font-size: 12px;
  font-family: 'DIN Alternate', 'Helvetica Neue', monospace;
}

.metric-trend.is-up {
  color: #52e0a0;
}

.metric-trend.is-down {
  color: #ff8f8f;
}

.metrics-tip {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 68px;
  color: #93a5bf;
  font-size: 13px;
}

.metrics-tip.is-error {
  color: #f56c6c;
}
</style>
