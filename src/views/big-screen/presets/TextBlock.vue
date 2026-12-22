<script setup lang="ts">
import { computed } from 'vue'
import type { ScreenComponentOptions, ScreenDataSource } from '../types'
import { useDataSource } from './useDataSource'

interface StatItem {
  label: string
  value: string | number
  color?: string
}

interface TextBlockData {
  items?: StatItem[]
}

const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    dataSource?: ScreenDataSource | null
    options?: ScreenComponentOptions | null
  }>(),
  {
    title: '数据指标',
    description: '',
  },
)

const defaultData: TextBlockData = {
  items: [
    { label: '总用户数', value: '12,345', color: '#409eff' },
    { label: '活跃用户', value: '8,901', color: '#67c23a' },
    { label: '今日新增', value: '256', color: '#e6a23c' },
    { label: '转化率', value: '23.5%', color: '#f56c6c' },
  ],
}

const { data, loading, error } = useDataSource<TextBlockData>(props, defaultData)
const statItems = computed(() => data.value?.items ?? defaultData.items ?? [])
const valueSize = computed(() => {
  const value = Number(props.options?.valueSize ?? 24)
  return Number.isFinite(value) ? Math.min(48, Math.max(12, value)) : 24
})
const alignLeft = computed(() => props.options?.align === 'left')
</script>

<template>
  <div class="preset-text-block">
    <div v-if="title" class="text-title">{{ title }}</div>
    <div v-if="loading" class="text-loading">加载中...</div>
    <div v-else-if="error" class="text-error">{{ error }}</div>
    <div v-else class="text-content" :class="{ 'align-left': alignLeft }">
      <div v-for="(item, index) in statItems" :key="index" class="stat-item">
        <div
          class="stat-value"
          :style="{ color: item.color || '#409eff', fontSize: `${valueSize}px` }"
        >
          {{ item.value }}
        </div>
        <div class="stat-label">{{ item.label }}</div>
      </div>
    </div>
    <div v-if="description" class="text-desc">{{ description }}</div>
  </div>
</template>

<style scoped>
.preset-text-block {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 12px;
  box-sizing: border-box;
}

.text-title {
  color: #e0e6f0;
  font-size: 14px;
  font-weight: 500;
  margin-bottom: 16px;
  padding-bottom: 8px;
  border-bottom: 1px solid #2a3a5e;
}

.text-content {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-content: flex-start;
}

.stat-item {
  flex: 1;
  min-width: 80px;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px 8px;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 8px;
  border: 1px solid rgba(42, 58, 94, 0.5);
  transition: all 0.3s;
}

.text-content.align-left .stat-item {
  align-items: flex-start;
  padding-left: 14px;
}

.stat-item:hover {
  background: rgba(64, 158, 255, 0.08);
  border-color: rgba(64, 158, 255, 0.3);
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  margin-bottom: 4px;
  font-family: 'DIN Alternate', 'Helvetica Neue', monospace;
}

.stat-label {
  font-size: 12px;
  color: #999;
}

.text-desc {
  color: #999;
  font-size: 12px;
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid #2a3a5e;
}

.text-loading,
.text-error {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #999;
  font-size: 13px;
}

.text-error {
  color: #f56c6c;
}
</style>
