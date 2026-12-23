<script lang="ts">
import type { ComponentOption } from '../component-options'

export default {
  label: '季度销售分组对比',
  options: [
    { key: 'showProfitRate', label: '显示利润率', type: 'switch', defaultValue: true },
    { key: 'highlightBest', label: '高亮最佳季度', type: 'switch', defaultValue: true },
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
  { title: '季度销售额与利润对比' },
)

const emit = defineEmits<{ itemClick: [item: { label: string; sales: number; profit: number; profitRate: number }] }>()

const defaultData: SeriesData = {
  xAxis: ['Q1', 'Q2', 'Q3', 'Q4'],
  series: [
    { name: '销售额', data: [320, 450, 380, 520] },
    { name: '利润', data: [120, 180, 150, 210] },
  ],
}

const { data, loading, error } = useDataSource<unknown>(props, defaultData)
const normalized = computed(() => normalizeSeries(data.value, defaultData))
const showProfitRate = computed(() => props.options?.showProfitRate !== false)
const highlightBest = computed(() => props.options?.highlightBest !== false)
const activeIndex = ref<number | null>(null)

const sales = computed(() => normalized.value.series[0]?.data ?? [])
const profit = computed(() => normalized.value.series[1]?.data ?? [])
const maxValue = computed(() => Math.max(1, ...sales.value, ...profit.value) * 1.15)

const groups = computed(() => {
  const rows = normalized.value.xAxis.map((label, index) => {
    const s = sales.value[index] ?? 0
    const p = profit.value[index] ?? 0
    return {
      index,
      label,
      sales: s,
      profit: p,
      profitRate: s > 0 ? (p / s) * 100 : 0,
      salesHeight: (s / maxValue.value) * 100,
      profitHeight: (p / maxValue.value) * 100,
    }
  })
  const best = rows.reduce<(typeof rows)[number] | undefined>(
    (bestRow, row) => (!bestRow || row.sales > bestRow.sales ? row : bestRow),
    undefined,
  )
  return rows.map((row) => ({ ...row, isBest: best?.index === row.index }))
})

function pick(index: number): void {
  const row = groups.value[index]
  if (!row) return
  activeIndex.value = index
  emit('itemClick', { label: row.label, sales: row.sales, profit: row.profit, profitRate: row.profitRate })
}
</script>

<template>
  <div class="quarter-sales-compare">
    <div class="widget-heading">
      <h2>{{ title }}</h2>
      <div class="legend">
        <span><i class="sales"></i>{{ normalized.series[0]?.name || '销售额' }}</span>
        <span><i class="profit"></i>{{ normalized.series[1]?.name || '利润' }}</span>
      </div>
    </div>
    <div v-if="loading" class="widget-tip">加载中...</div>
    <div v-else-if="error" class="widget-tip is-error">{{ error }}</div>
    <div v-else-if="groups.length === 0" class="widget-tip">暂无季度数据</div>
    <div v-else class="chart-area">
      <div class="grid-overlay">
        <span v-for="ratio in [0, 0.25, 0.5, 0.75, 1]" :key="ratio"></span>
      </div>
      <div class="group-row">
        <button
          v-for="group in groups"
          :key="group.index"
          type="button"
          class="group-col"
          :class="{ 'is-best': highlightBest && group.isBest, 'is-active': activeIndex === group.index }"
          @mouseenter="activeIndex = group.index"
          @mouseleave="activeIndex = null"
          @click.stop="pick(group.index)"
        >
          <span v-if="highlightBest && group.isBest" class="best-crown">最佳</span>
          <div class="bars">
            <div class="bar-slot">
              <span class="bar sales" :style="{ height: `${group.salesHeight}%` }">
                <em>{{ formatNumber(group.sales, 0) }}</em>
              </span>
            </div>
            <div class="bar-slot">
              <span class="bar profit" :style="{ height: `${group.profitHeight}%` }">
                <em>{{ formatNumber(group.profit, 0) }}</em>
              </span>
            </div>
          </div>
          <span class="group-label">{{ group.label }}</span>
          <span v-if="showProfitRate" class="rate-tag">毛利 {{ group.profitRate.toFixed(1) }}%</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.quarter-sales-compare {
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
  flex-wrap: wrap;
  gap: 6px 12px;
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

.legend {
  display: flex;
  gap: 12px;
  color: #8ba6bf;
  font-size: 11px;
}

.legend span {
  display: inline-flex;
  gap: 5px;
  align-items: center;
}

.legend i {
  width: 8px;
  height: 8px;
  border-radius: 2px;
}

.legend i.sales {
  background: linear-gradient(180deg, #4fc3ff, #1c5f9e);
}

.legend i.profit {
  background: linear-gradient(180deg, #63e6be, #218d74);
}

.chart-area {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

.grid-overlay {
  position: absolute;
  inset: 0 0 42px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  pointer-events: none;
}

.grid-overlay span {
  height: 1px;
  background: rgb(96 176 255 / 12%);
  background-image: linear-gradient(90deg, rgb(96 176 255 / 12%) 50%, transparent 0);
  background-size: 8px 1px;
}

.group-row {
  position: relative;
  display: flex;
  flex: 1;
  gap: 10px;
  align-items: stretch;
  min-height: 0;
}

.group-col {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  min-width: 0;
  padding: 0;
  color: inherit;
  font: inherit;
  cursor: pointer;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 5px;
  transition: background 0.2s ease, border-color 0.2s ease;
}

.group-col:hover,
.group-col.is-active {
  background: rgb(45 92 136 / 22%);
  border-color: rgb(96 176 255 / 24%);
}

.group-col.is-best {
  background: linear-gradient(180deg, rgb(79 195 255 / 10%), transparent 70%);
}

.best-crown {
  position: absolute;
  top: 0;
  padding: 1px 7px;
  color: #ffc86b;
  font-size: 10px;
  background: rgb(255 200 107 / 12%);
  border: 1px solid rgb(255 200 107 / 32%);
  border-radius: 8px;
}

.bars {
  display: flex;
  flex: 1;
  gap: 5px;
  align-items: flex-end;
  justify-content: center;
  width: 100%;
  min-height: 0;
  padding: 18px 8px 0;
  box-sizing: border-box;
}

.bar-slot {
  display: flex;
  flex: none;
  align-items: flex-end;
  width: 26%;
  max-width: 34px;
  height: 100%;
}

.bar {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  width: 100%;
  border-radius: 3px 3px 0 0;
  transition: height 0.35s ease, filter 0.2s ease;
}

.bar.sales {
  background: linear-gradient(180deg, #4fc3ff, rgb(28 95 158 / 35%));
  box-shadow: 0 0 12px rgb(79 195 255 / 22%);
}

.bar.profit {
  background: linear-gradient(180deg, #63e6be, rgb(33 141 116 / 32%));
  box-shadow: 0 0 12px rgb(99 230 190 / 18%);
}

.group-col:hover .bar,
.group-col.is-active .bar {
  filter: brightness(1.2);
}

.bar em {
  position: absolute;
  bottom: calc(100% + 3px);
  left: 50%;
  color: #b9d9f2;
  font-size: 10px;
  font-style: normal;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
  white-space: nowrap;
  transform: translateX(-50%);
}

.group-label {
  flex: none;
  margin-top: 6px;
  color: #dceeff;
  font-size: 13px;
  font-weight: 600;
}

.rate-tag {
  flex: none;
  margin-top: 3px;
  color: #6fd4ff;
  font-size: 10px;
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
  .bar,
  .group-col {
    transition: none;
  }
}
</style>
