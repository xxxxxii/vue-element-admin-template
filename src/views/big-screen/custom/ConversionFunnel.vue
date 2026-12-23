<script lang="ts">
import type { ComponentOption } from '../component-options'

export default {
  label: '订单转化漏斗',
  options: [
    { key: 'showRate', label: '显示环节转化率', type: 'switch', defaultValue: true },
  ] satisfies ComponentOption[],
}
</script>

<script setup lang="ts">
import { computed, inject } from 'vue'
import { screenQueryKey } from '../context'
import type { ScreenComponentOptions, ScreenDataSource } from '../types'
import { useDataSource } from '../presets/useDataSource'

interface FunnelItem {
  name: string
  value: number
  color?: string
}

interface FunnelData {
  items?: FunnelItem[]
}

const props = withDefaults(
  defineProps<{
    title?: string
    dataSource?: ScreenDataSource | null
    options?: ScreenComponentOptions | null
  }>(),
  {
    title: '订单转化漏斗',
  },
)

const defaultData: FunnelData = {
  items: [
    { name: '访问客户', value: 12860, color: '#3aaed8' },
    { name: '意向客户', value: 8640, color: '#38bdd0' },
    { name: '方案确认', value: 5260, color: '#43cfb7' },
    { name: '合同签订', value: 3180, color: '#69d6a0' },
    { name: '完成回款', value: 2160, color: '#9bdc83' },
  ],
}

const screenQuery = inject(screenQueryKey, null)
const period = computed(() => screenQuery?.value.period || '本年度')
const { data, loading, error } = useDataSource<FunnelData>(props, defaultData)
const items = computed(() => data.value?.items ?? defaultData.items ?? [])
const maxValue = computed(() => Math.max(1, ...items.value.map((item) => item.value)))
const showRate = computed(() => props.options?.showRate !== false)

function conversionRate(index: number): string {
  if (index === 0) return '100%'
  const current = items.value[index]
  const previous = items.value[index - 1]
  if (!current || !previous || previous.value <= 0) return '--'
  return `${((current.value / previous.value) * 100).toFixed(1)}%`
}
</script>

<template>
  <div class="conversion-funnel">
    <div class="widget-heading">
      <h2>{{ title }}</h2>
      <span>{{ period }}</span>
    </div>
    <div v-if="loading" class="widget-tip">加载中...</div>
    <div v-else-if="error" class="widget-tip is-error">{{ error }}</div>
    <div v-else class="funnel-list">
      <div v-for="(item, index) in items" :key="`${item.name}-${index}`" class="funnel-row">
        <span class="stage-name">{{ item.name }}</span>
        <div class="funnel-track">
          <div
            class="funnel-bar"
            :style="{
              width: `${Math.max(18, (item.value / maxValue) * 100)}%`,
              background: `linear-gradient(90deg, ${item.color || '#3aaed8'}33, ${item.color || '#3aaed8'})`,
            }"
          >
            <span>{{ item.value.toLocaleString('zh-CN') }}</span>
          </div>
        </div>
        <span v-if="showRate" class="conversion-rate">{{ conversionRate(index) }}</span>
      </div>
      <div v-if="items.length === 0" class="widget-tip">暂无转化数据</div>
    </div>
  </div>
</template>

<style scoped>
.conversion-funnel {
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

.funnel-list {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 10px;
  justify-content: center;
  min-height: 0;
}

.funnel-row {
  display: flex;
  gap: 10px;
  align-items: center;
  min-height: 34px;
}

.stage-name {
  flex: none;
  width: 56px;
  color: #91a9bf;
  font-size: 12px;
}

.funnel-track {
  display: flex;
  flex: 1;
  align-items: center;
  min-width: 0;
  height: 32px;
}

.funnel-bar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  min-width: 54px;
  height: 100%;
  padding: 0 10px;
  box-sizing: border-box;
  color: #effbff;
  font-size: 12px;
  font-family: 'DIN Alternate', 'Helvetica Neue', monospace;
  clip-path: polygon(4% 0, 100% 0, 96% 100%, 0 100%);
  transition: width 0.35s ease;
}

.conversion-rate {
  flex: none;
  width: 46px;
  color: #6fcdb9;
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
  .funnel-bar {
    transition: none;
  }
}
</style>
