<script lang="ts">
import type { ComponentOption } from '../component-options'

export default {
  label: '排行榜',
  options: [
    {
      key: 'maxItems',
      label: '最多显示条数（0=全部）',
      type: 'number',
      defaultValue: 0,
      min: 0,
      max: 20,
      step: 1,
    },
    { key: 'showBar', label: '显示进度条', type: 'switch', defaultValue: true },
  ] satisfies ComponentOption[],
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import type { ScreenComponentOptions, ScreenDataSource } from '../types'
import { useDataSource } from '../presets/useDataSource'

interface RankItem {
  name: string
  value: number
  unit?: string
}

interface RankingData {
  items?: RankItem[]
}

const props = withDefaults(
  defineProps<{
    title?: string
    dataSource?: ScreenDataSource | null
    options?: ScreenComponentOptions | null
  }>(),
  {
    title: '区域销售排行',
  },
)

const emit = defineEmits<{
  itemClick: [item: RankItem]
}>()

function handleItemClick(item: RankItem): void {
  emit('itemClick', item)
}

const defaultData: RankingData = {
  items: [
    { name: '华东区', value: 1234, unit: '万' },
    { name: '华南区', value: 987, unit: '万' },
    { name: '华北区', value: 856, unit: '万' },
    { name: '西南区', value: 456, unit: '万' },
    { name: '西北区', value: 267, unit: '万' },
  ],
}

const { data, loading, error } = useDataSource<RankingData>(props, defaultData)

const items = computed(() => data.value?.items ?? defaultData.items ?? [])
const visibleItems = computed(() => {
  const limit = Number(props.options?.maxItems ?? 0)
  return Number.isFinite(limit) && limit > 0 ? items.value.slice(0, limit) : items.value
})
const showBar = computed(() => props.options?.showBar !== false)
const maxValue = computed(() => Math.max(1, ...visibleItems.value.map((item) => item.value)))

const rankClass = (index: number): string => (index < 3 ? `rank-${index + 1}` : 'rank-normal')
</script>

<template>
  <div class="custom-ranking-list">
    <div v-if="title" class="widget-title">{{ title }}</div>
    <div v-if="loading" class="widget-tip">加载中...</div>
    <div v-else-if="error" class="widget-tip is-error">{{ error }}</div>
    <div v-else class="ranking-body">
      <button
        v-for="(item, index) in visibleItems"
        :key="`${item.name}-${index}`"
        type="button"
        class="ranking-row"
        @click.stop="handleItemClick(item)"
      >
        <span class="rank-index" :class="rankClass(index)">{{ index + 1 }}</span>
        <span class="rank-name" :title="item.name">{{ item.name }}</span>
        <span v-if="showBar" class="rank-bar">
          <span class="rank-bar-inner" :style="{ width: `${Math.round((item.value / maxValue) * 100)}%` }"></span>
        </span>
        <span class="rank-value">{{ item.value.toLocaleString() }}<small>{{ item.unit || '' }}</small></span>
      </button>
      <div v-if="visibleItems.length === 0" class="widget-tip">暂无数据</div>
    </div>
  </div>
</template>

<style scoped>
.custom-ranking-list {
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
  margin-bottom: 10px;
  padding-left: 4px;
  color: #e0e6f0;
  font-size: 14px;
  font-weight: 500;
}

.ranking-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 8px;
  justify-content: center;
  min-height: 0;
  overflow: auto;
}

.ranking-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 24px;
  padding: 0;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 4px;
}

.ranking-row:hover {
  background: rgb(64 158 255 / 8%);
}

.ranking-row:focus-visible {
  outline: 1px solid #409eff;
  outline-offset: 2px;
}

.rank-index {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  color: #93a5bf;
  font-size: 12px;
  font-weight: 700;
  background: rgb(42 58 94 / 45%);
  border-radius: 4px;
}

.rank-1 {
  color: #1b2432;
  background: linear-gradient(135deg, #ffd666, #e6a23c);
}

.rank-2 {
  color: #1b2432;
  background: linear-gradient(135deg, #d6e4f5, #9fb3cc);
}

.rank-3 {
  color: #1b2432;
  background: linear-gradient(135deg, #f0b27a, #c97b3a);
}

.rank-name {
  flex: none;
  width: 62px;
  overflow: hidden;
  color: #c6d4e6;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rank-bar {
  flex: 1;
  height: 8px;
  overflow: hidden;
  background: rgb(42 58 94 / 45%);
  border-radius: 6px;
}

.rank-bar-inner {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, rgb(64 158 255 / 55%), #409eff);
  border-radius: 6px;
  transition: width 0.4s ease;
}

.rank-value {
  flex: none;
  min-width: 58px;
  color: #e8f2ff;
  font-size: 13px;
  font-weight: 600;
  font-family: 'DIN Alternate', 'Helvetica Neue', monospace;
  text-align: right;
}

.rank-value small {
  margin-left: 2px;
  color: #8fa6c4;
  font-size: 10px;
  font-weight: 400;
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

@media (prefers-reduced-motion: reduce) {
  .rank-bar-inner {
    transition: none;
  }
}
</style>
