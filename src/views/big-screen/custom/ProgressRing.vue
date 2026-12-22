<script lang="ts">
import type { ComponentOption } from '../component-options'

export default {
  label: '环形进度',
  options: [
    {
      key: 'ringSize',
      label: '圆环尺寸（px）',
      type: 'number',
      defaultValue: 76,
      min: 48,
      max: 140,
      step: 4,
    },
    { key: 'showLabel', label: '显示名称', type: 'switch', defaultValue: true },
  ] satisfies ComponentOption[],
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import type { ScreenComponentOptions, ScreenDataSource } from '../types'
import { useDataSource } from '../presets/useDataSource'

interface ProgressItem {
  label: string
  value: number
  total?: number
  unit?: string
  color?: string
}

interface ProgressData {
  items?: ProgressItem[]
}

const props = withDefaults(
  defineProps<{
    title?: string
    dataSource?: ScreenDataSource | null
    options?: ScreenComponentOptions | null
  }>(),
  {
    title: '目标完成度',
  },
)

const defaultData: ProgressData = {
  items: [
    { label: '销售目标', value: 78, total: 100, unit: '%', color: '#409eff' },
    { label: '生产计划', value: 64, total: 100, unit: '%', color: '#67c23a' },
    { label: '客户满意度', value: 92, total: 100, unit: '%', color: '#e6a23c' },
    { label: '回款率', value: 51, total: 100, unit: '%', color: '#f56c6c' },
  ],
}

const { data, loading, error } = useDataSource<ProgressData>(props, defaultData)

const items = computed(() => data.value?.items ?? defaultData.items ?? [])
const ringSize = computed(() => {
  const value = Number(props.options?.ringSize ?? 76)
  return Number.isFinite(value) ? Math.min(140, Math.max(48, value)) : 76
})
const showLabel = computed(() => props.options?.showLabel !== false)

function percentOf(item: ProgressItem): number {
  const total = item.total ?? 100
  if (!Number.isFinite(total) || total <= 0) return 0
  return Math.max(0, Math.min(100, Math.round((item.value / total) * 100)))
}
</script>

<template>
  <div class="custom-progress-ring">
    <div v-if="title" class="widget-title">{{ title }}</div>
    <div v-if="loading" class="widget-tip">加载中...</div>
    <div v-else-if="error" class="widget-tip is-error">{{ error }}</div>
    <div v-else class="ring-list">
      <div v-for="(item, index) in items" :key="index" class="ring-item">
        <div
          class="ring"
          :style="{
            width: `${ringSize}px`,
            background: `conic-gradient(${item.color || '#409eff'} ${percentOf(item) * 3.6}deg, rgba(42, 58, 94, 0.55) 0deg)`,
          }"
        >
          <div class="ring-inner">
            <span class="ring-value">
              {{ percentOf(item) }}<small>{{ item.unit || '%' }}</small>
            </span>
          </div>
        </div>
        <div v-if="showLabel" class="ring-label">{{ item.label }}</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.custom-progress-ring {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: 10px 12px;
  overflow: hidden;
  box-sizing: border-box;
}

.widget-title {
  margin-bottom: 8px;
  padding-left: 4px;
  color: #e0e6f0;
  font-size: 14px;
  font-weight: 500;
}

.ring-list {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: 8px 12px;
  align-items: center;
  justify-content: space-around;
  min-height: 0;
}

.ring-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  min-width: 60px;
}

.ring {
  display: flex;
  align-items: center;
  justify-content: center;
  width: clamp(58px, 5vw, 88px);
  aspect-ratio: 1;
  border-radius: 50%;
  box-shadow: 0 0 14px rgb(64 158 255 / 12%);
}

.ring-inner {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 74%;
  height: 74%;
  background: #0e1a2c;
  border-radius: 50%;
}

.ring-value {
  color: #e8f2ff;
  font-size: clamp(12px, 1.1vw, 18px);
  font-weight: 700;
  font-family: 'DIN Alternate', 'Helvetica Neue', monospace;
}

.ring-value small {
  margin-left: 1px;
  font-size: 10px;
  font-weight: 400;
  color: #8fa6c4;
}

.ring-label {
  max-width: 90px;
  overflow: hidden;
  color: #93a5bf;
  font-size: 12px;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.widget-tip {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  color: #999;
  font-size: 13px;
}

.widget-tip.is-error {
  color: #f56c6c;
}
</style>
