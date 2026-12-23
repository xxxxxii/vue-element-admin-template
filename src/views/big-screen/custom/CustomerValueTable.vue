<script lang="ts">
import type { ComponentOption } from '../component-options'

export default {
  label: '客户价值明细',
  options: [
    { key: 'showRank', label: '显示排名徽标', type: 'switch', defaultValue: true },
    { key: 'showBar', label: '显示续约率进度条', type: 'switch', defaultValue: true },
    { key: 'compact', label: '紧凑模式', type: 'switch', defaultValue: false },
  ] satisfies ComponentOption[],
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import type { ScreenComponentOptions, ScreenDataSource } from '../types'
import { useDataSource } from '../presets/useDataSource'
import { DETAIL_PALETTE, normalizeTable, parsePercent, type TableData } from './detail-utils'

const props = withDefaults(
  defineProps<{
    title?: string
    dataSource?: ScreenDataSource | null
    options?: ScreenComponentOptions | null
  }>(),
  { title: '重点客户经营明细' },
)

const emit = defineEmits<{ itemClick: [item: Record<string, string | number>] }>()

const defaultData: TableData = {
  columns: [
    { key: 'customer', label: '客户' },
    { key: 'amount', label: '贡献收入' },
    { key: 'orders', label: '订单数' },
    { key: 'renewal', label: '续约率' },
  ],
  rows: [
    { customer: '两江智慧城市', amount: '326.8 万', orders: 128, renewal: '96%' },
    { customer: '渝北数字产业园', amount: '284.5 万', orders: 106, renewal: '92%' },
    { customer: '西部数据服务', amount: '236.2 万', orders: 98, renewal: '89%' },
    { customer: '山城智能制造', amount: '188.6 万', orders: 82, renewal: '86%' },
    { customer: '长江云谷科技', amount: '152.3 万', orders: 74, renewal: '83%' },
  ],
}

const { data, loading, error } = useDataSource<unknown>(props, defaultData)
const table = computed(() => normalizeTable(data.value, defaultData))
const showRank = computed(() => props.options?.showRank !== false)
const showBar = computed(() => props.options?.showBar !== false)
const compact = computed(() => props.options?.compact === true)

const nameKey = computed(() => table.value.columns[0]?.key ?? '')
const percentKey = computed(() =>
  table.value.columns.find((col) => /率|占比|renewal|rate/i.test(col.key + col.label))?.key ?? '',
)

function cellsOf(row: Record<string, string | number>) {
  return table.value.columns
    .filter((col) => col.key !== nameKey.value && col.key !== percentKey.value)
    .map((col) => ({ key: col.key, label: col.label, value: row[col.key] ?? '' }))
}

function percentOf(row: Record<string, string | number>): number {
  if (!percentKey.value) return 0
  return Math.max(0, Math.min(100, parsePercent(row[percentKey.value])))
}
</script>

<template>
  <div class="customer-value-table" :class="{ 'is-compact': compact }">
    <div class="widget-heading">
      <h2>{{ title }}</h2>
      <span class="count-badge">{{ table.rows.length }} 家客户</span>
    </div>
    <div v-if="loading" class="widget-tip">加载中...</div>
    <div v-else-if="error" class="widget-tip is-error">{{ error }}</div>
    <div v-else-if="table.rows.length === 0" class="widget-tip">暂无客户明细</div>
    <div v-else class="customer-list">
      <button
        v-for="(row, index) in table.rows"
        :key="index"
        type="button"
        class="customer-card"
        :style="{ '--row-color': DETAIL_PALETTE[index % DETAIL_PALETTE.length] }"
        @click.stop="emit('itemClick', row)"
      >
        <span v-if="showRank" class="rank-badge" :class="index < 3 ? `top-${index + 1}` : ''">{{ index + 1 }}</span>
        <div class="customer-main">
          <div class="customer-name" :title="String(row[nameKey] ?? '')">{{ row[nameKey] }}</div>
          <div class="customer-meta">
            <span v-for="cell in cellsOf(row)" :key="cell.key">
              {{ cell.label }} <b>{{ cell.value }}</b>
            </span>
          </div>
        </div>
        <div v-if="percentKey" class="renewal-box">
          <span class="renewal-value">{{ row[percentKey] }}</span>
          <div v-if="showBar" class="renewal-track">
            <span class="renewal-fill" :style="{ width: `${percentOf(row)}%` }"></span>
          </div>
        </div>
      </button>
    </div>
  </div>
</template>

<style scoped>
.customer-value-table {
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

.count-badge {
  padding: 2px 8px;
  color: #6fd4ff;
  font-size: 10px;
  background: rgb(64 158 255 / 12%);
  border: 1px solid rgb(96 176 255 / 25%);
  border-radius: 10px;
}

.customer-list {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 7px;
  min-height: 0;
  overflow: auto;
}

.customer-card {
  display: flex;
  flex: none;
  gap: 10px;
  align-items: center;
  width: 100%;
  min-height: 46px;
  padding: 8px 10px;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  background: linear-gradient(90deg, rgb(29 61 91 / 52%), rgb(14 29 49 / 36%));
  border: 1px solid rgb(100 181 229 / 12%);
  border-radius: 5px;
  transition: border-color 0.2s ease, background 0.2s ease, transform 0.2s ease;
}

.customer-card:hover {
  background: linear-gradient(90deg, rgb(42 88 130 / 62%), rgb(16 35 58 / 48%));
  border-color: rgb(111 198 255 / 45%);
  transform: translateX(3px);
}

.customer-card:focus-visible {
  outline: 1px solid #67c8ff;
  outline-offset: 2px;
}

.rank-badge {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  color: #93a5bf;
  font-size: 11px;
  font-weight: 700;
  background: rgb(42 58 94 / 60%);
  border-radius: 4px;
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

.customer-main {
  flex: 1;
  min-width: 0;
}

.customer-name {
  overflow: hidden;
  color: #e2f0ff;
  font-size: 13px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.customer-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  margin-top: 3px;
  color: #7793ad;
  font-size: 11px;
}

.customer-meta b {
  color: var(--row-color);
  font-weight: 600;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
}

.renewal-box {
  flex: none;
  width: 76px;
  text-align: right;
}

.renewal-value {
  color: #63e6be;
  font-size: 13px;
  font-weight: 600;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
}

.renewal-track {
  height: 4px;
  margin-top: 5px;
  overflow: hidden;
  background: rgb(42 58 94 / 65%);
  border-radius: 4px;
}

.renewal-fill {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, rgb(99 230 190 / 45%), #63e6be);
  border-radius: 4px;
  transition: width 0.35s ease;
}

.is-compact .customer-card {
  min-height: 36px;
  padding: 5px 8px;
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
  .customer-card,
  .renewal-fill {
    transition: none;
  }
}
</style>
