<script lang="ts">
import type { ComponentOption } from '../component-options'

export default {
  label: '业务收入阶梯占比',
  options: [
    { key: 'showTotal', label: '显示收入合计', type: 'switch', defaultValue: true },
    { key: 'showRank', label: '显示排名', type: 'switch', defaultValue: true },
  ] satisfies ComponentOption[],
}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ScreenComponentOptions, ScreenDataSource } from '../types'
import { useDataSource } from '../presets/useDataSource'
import {
  DETAIL_PALETTE,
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
  { title: '业务收入构成' },
)

const emit = defineEmits<{ itemClick: [item: { name: string; value: number; percent: number }] }>()

const defaultData: ItemsData = {
  items: [
    { name: '智慧园区', value: 335 },
    { name: '数据服务', value: 274 },
    { name: '设备租赁', value: 235 },
    { name: '运维服务', value: 210 },
    { name: '其他', value: 120 },
  ],
}

const { data, loading, error } = useDataSource<unknown>(props, defaultData)
const rows = computed(() => {
  const items = normalizeItems(data.value, defaultData).items
  const total = items.reduce((sum, item) => sum + Math.max(0, item.value), 0)
  return [...items]
    .sort((a, b) => b.value - a.value)
    .map((item, index) => ({
      index,
      name: getItemName(item, `业务 ${index + 1}`),
      value: Math.max(0, item.value),
      percent: total > 0 ? (Math.max(0, item.value) / total) * 100 : 0,
      color: item.color || DETAIL_PALETTE[index % DETAIL_PALETTE.length],
    }))
})
const total = computed(() => rows.value.reduce((sum, row) => sum + row.value, 0))
const maxPercent = computed(() => Math.max(1, ...rows.value.map((row) => row.percent)))
const showTotal = computed(() => props.options?.showTotal !== false)
const showRank = computed(() => props.options?.showRank !== false)
const activeIndex = ref<number | null>(null)

function pick(index: number): void {
  const row = rows.value[index]
  if (!row) return
  emit('itemClick', { name: row.name, value: row.value, percent: row.percent })
}
</script>

<template>
  <div class="revenue-share-bars">
    <div class="widget-heading">
      <h2>{{ title }}</h2>
      <span v-if="showTotal" class="total-tag">合计 <b>{{ formatNumber(total, 0) }}</b> 万元</span>
    </div>
    <div v-if="loading" class="widget-tip">加载中...</div>
    <div v-else-if="error" class="widget-tip is-error">{{ error }}</div>
    <div v-else-if="rows.length === 0" class="widget-tip">暂无收入数据</div>
    <div v-else class="share-list">
      <button
        v-for="row in rows"
        :key="row.index"
        type="button"
        class="share-row"
        :class="{ 'is-active': activeIndex === row.index }"
        :style="{ '--row-color': row.color }"
        @mouseenter="activeIndex = row.index"
        @mouseleave="activeIndex = null"
        @click.stop="pick(row.index)"
      >
        <span v-if="showRank" class="rank-badge" :class="row.index < 3 ? `top-${row.index + 1}` : ''">
          {{ row.index + 1 }}
        </span>
        <span class="share-name">{{ row.name }}</span>
        <div class="share-track">
          <span class="share-fill" :style="{ width: `${(row.percent / maxPercent) * 100}%` }">
            <i class="share-cap"></i>
          </span>
        </div>
        <span class="share-value">{{ formatNumber(row.value, 0) }}</span>
        <span class="share-percent">{{ row.percent.toFixed(1) }}%</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.revenue-share-bars {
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
  margin-bottom: 12px;
}

.widget-heading h2 {
  margin: 0;
  color: #dceeff;
  font-size: 15px;
  font-weight: 500;
}

.total-tag {
  color: #8299ae;
  font-size: 11px;
}

.total-tag b {
  color: #4fc3ff;
  font-size: 14px;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
}

.share-list {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 9px;
  justify-content: center;
  min-height: 0;
}

.share-row {
  display: flex;
  gap: 9px;
  align-items: center;
  width: 100%;
  min-height: 30px;
  padding: 4px 7px;
  color: inherit;
  font: inherit;
  cursor: pointer;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 4px;
  transition: background 0.2s ease, border-color 0.2s ease;
}

.share-row:hover,
.share-row.is-active {
  background: rgb(45 92 136 / 30%);
  border-color: rgb(96 176 255 / 24%);
}

.rank-badge {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 19px;
  height: 19px;
  color: #93a5bf;
  font-size: 10px;
  font-weight: 700;
  background: rgb(42 58 94 / 60%);
  border-radius: 3px;
}

.rank-badge.top-1 {
  color: #1b2432;
  background: linear-gradient(135deg, #ffd666, #e6a23c);
}

.rank-badge.top-2 {
  color: #1b2432;
  background: linear-gradient(135deg, #d6e4f5, #9fb3cc);
}

.rank-badge.top-3 {
  color: #1b2432;
  background: linear-gradient(135deg, #f0b27a, #c97b3a);
}

.share-name {
  flex: none;
  width: 64px;
  overflow: hidden;
  color: #c8d9ec;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.share-track {
  flex: 1;
  height: 12px;
  min-width: 0;
  background: rgb(42 58 94 / 45%);
  border-radius: 3px;
}

.share-fill {
  position: relative;
  display: block;
  height: 100%;
  background: linear-gradient(90deg, color-mix(in srgb, var(--row-color) 35%, transparent), var(--row-color));
  border-radius: 3px;
  box-shadow: 0 0 12px color-mix(in srgb, var(--row-color) 35%, transparent);
  transition: width 0.35s ease;
}

.share-cap {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 2px;
  background: #eaf9ff;
  box-shadow: 0 0 8px #eaf9ff;
}

.share-value {
  flex: none;
  width: 46px;
  color: #e8f3ff;
  font-size: 12px;
  font-weight: 600;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
  text-align: right;
}

.share-percent {
  flex: none;
  width: 46px;
  color: var(--row-color);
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
  .share-row,
  .share-fill {
    transition: none;
  }
}
</style>
