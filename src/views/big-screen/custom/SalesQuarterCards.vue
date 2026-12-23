<script lang="ts">
import type { ComponentOption } from '../component-options'

export default {
  label: '季度销售卡片',
  options: [
    { key: 'showTarget', label: '显示目标完成率', type: 'switch', defaultValue: true },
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
  { title: '季度销售明细' },
)

const emit = defineEmits<{ itemClick: [item: Record<string, string | number>] }>()

const defaultData: TableData = {
  columns: [
    { key: 'quarter', label: '季度' },
    { key: 'sales', label: '销售额' },
    { key: 'profit', label: '销售利润' },
    { key: 'margin', label: '利润率' },
    { key: 'target', label: '目标完成率' },
  ],
  rows: [
    { quarter: 'Q1', sales: '320 万', profit: '120 万', margin: '37.5%', target: '80.0%' },
    { quarter: 'Q2', sales: '450 万', profit: '180 万', margin: '40.0%', target: '90.0%' },
    { quarter: 'Q3', sales: '380 万', profit: '150 万', margin: '39.5%', target: '79.2%' },
    { quarter: 'Q4', sales: '520 万', profit: '210 万', margin: '40.4%', target: '86.7%' },
  ],
}

const { data, loading, error } = useDataSource<unknown>(props, defaultData)
const table = computed(() => normalizeTable(data.value, defaultData))
const showTarget = computed(() => props.options?.showTarget !== false)
const compact = computed(() => props.options?.compact === true)

const cols = computed(() => table.value.columns)
const quarterKey = computed(() => cols.value[0]?.key ?? 'quarter')
const salesKey = computed(() => cols.value.find((c) => /sales|销售/i.test(c.key + c.label))?.key ?? cols.value[1]?.key ?? '')
const profitKey = computed(() => cols.value.find((c) => /profit|利润/i.test(c.key + c.label))?.key ?? cols.value[2]?.key ?? '')
const marginKey = computed(() => cols.value.find((c) => /margin|利润率/i.test(c.key + c.label))?.key ?? '')
const targetKey = computed(() => cols.value.find((c) => /target|完成率/i.test(c.key + c.label))?.key ?? '')

const radius = 20
const circumference = 2 * Math.PI * radius

function targetPercent(row: Record<string, string | number>): number {
  return Math.max(0, Math.min(100, parsePercent(row[targetKey.value])))
}
</script>

<template>
  <div class="sales-quarter-cards" :class="{ 'is-compact': compact }">
    <div class="widget-heading">
      <h2>{{ title }}</h2>
      <span>{{ table.rows.length }} 个季度</span>
    </div>
    <div v-if="loading" class="widget-tip">加载中...</div>
    <div v-else-if="error" class="widget-tip is-error">{{ error }}</div>
    <div v-else-if="table.rows.length === 0" class="widget-tip">暂无季度明细</div>
    <div v-else class="quarter-grid">
      <button
        v-for="(row, index) in table.rows"
        :key="index"
        type="button"
        class="quarter-card"
        :style="{ '--card-color': DETAIL_PALETTE[index % DETAIL_PALETTE.length] }"
        @click.stop="emit('itemClick', row)"
      >
        <div class="card-head">
          <span class="quarter-name">{{ row[quarterKey] }}</span>
          <span v-if="marginKey" class="margin-badge">利润率 {{ row[marginKey] }}</span>
        </div>
        <div class="card-body">
          <div class="card-numbers">
            <div class="primary-metric">
              <small>{{ cols[1]?.label || '销售额' }}</small>
              <strong>{{ row[salesKey] }}</strong>
            </div>
            <div v-if="profitKey" class="secondary-metric">
              <small>{{ cols[2]?.label || '销售利润' }}</small>
              <span>{{ row[profitKey] }}</span>
            </div>
          </div>
          <div v-if="showTarget && targetKey" class="target-ring">
            <svg viewBox="0 0 52 52" role="img" :aria-label="`${row[quarterKey]} 目标完成率 ${row[targetKey]}`">
              <circle cx="26" cy="26" :r="radius" fill="none" stroke="rgb(42 58 94 / 70%)" stroke-width="4" />
              <circle
                cx="26"
                cy="26"
                :r="radius"
                fill="none"
                :stroke="targetPercent(row) >= 85 ? '#63e6be' : '#4fc3ff'"
                stroke-width="4"
                stroke-linecap="round"
                :stroke-dasharray="circumference"
                :stroke-dashoffset="circumference * (1 - targetPercent(row) / 100)"
                transform="rotate(-90 26 26)"
                class="ring-progress"
              />
            </svg>
            <span class="ring-label">{{ row[targetKey] }}</span>
          </div>
        </div>
      </button>
    </div>
  </div>
</template>

<style scoped>
.sales-quarter-cards {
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

.widget-heading > span {
  color: #6689a8;
  font-size: 11px;
}

.quarter-grid {
  display: grid;
  flex: 1;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
  min-height: 0;
}

.quarter-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
  padding: 10px 12px;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  background: linear-gradient(135deg, rgb(29 61 91 / 60%), rgb(12 29 49 / 45%));
  border: 1px solid rgb(100 181 229 / 14%);
  border-top: 2px solid var(--card-color);
  border-radius: 6px;
  transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
}

.quarter-card:hover {
  transform: translateY(-2px);
  border-color: var(--card-color);
  box-shadow: 0 6px 18px rgb(0 0 0 / 28%);
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.quarter-name {
  color: var(--card-color);
  font-size: 15px;
  font-weight: 700;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
}

.margin-badge {
  padding: 2px 6px;
  color: #63e6be;
  font-size: 10px;
  background: rgb(99 230 190 / 10%);
  border-radius: 3px;
}

.card-body {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
  margin-top: 6px;
}

.card-numbers {
  min-width: 0;
}

.primary-metric small,
.secondary-metric small {
  display: block;
  color: #7793ad;
  font-size: 10px;
}

.primary-metric strong {
  display: block;
  color: #eaf6ff;
  font-size: clamp(16px, 1.4vw, 22px);
  font-weight: 700;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
  white-space: nowrap;
}

.secondary-metric {
  display: flex;
  gap: 6px;
  align-items: baseline;
  margin-top: 2px;
}

.secondary-metric span {
  color: #b7d3ea;
  font-size: 11px;
}

.target-ring {
  position: relative;
  flex: none;
  width: 50px;
  height: 50px;
}

.target-ring svg {
  display: block;
  width: 100%;
  height: 100%;
}

.ring-progress {
  transition: stroke-dashoffset 0.35s ease;
}

.ring-label {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #dceeff;
  font-size: 9px;
  font-weight: 600;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
}

.is-compact .quarter-card {
  padding: 7px 9px;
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
  .quarter-card,
  .ring-progress {
    transition: none;
  }
}
</style>
