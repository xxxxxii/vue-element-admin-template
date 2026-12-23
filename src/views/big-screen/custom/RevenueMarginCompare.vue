<script lang="ts">
import type { ComponentOption } from '../component-options'

export default {
  label: '收支镜像毛利对比',
  options: [
    { key: 'showMargin', label: '显示毛利率', type: 'switch', defaultValue: true },
    { key: 'showValue', label: '显示数值', type: 'switch', defaultValue: true },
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
  { title: '业务收入与成本对比' },
)

const emit = defineEmits<{ itemClick: [item: { name: string; revenue: number; cost: number; margin: number }] }>()

const defaultData: SeriesData = {
  xAxis: ['智慧园区', '数据服务', '设备租赁', '运维服务', '其他'],
  series: [
    { name: '业务收入', data: [335, 274, 235, 210, 120] },
    { name: '业务成本', data: [188, 142, 136, 128, 82] },
  ],
}

const { data, loading, error } = useDataSource<unknown>(props, defaultData)
const normalized = computed(() => normalizeSeries(data.value, defaultData))
const showMargin = computed(() => props.options?.showMargin !== false)
const showValue = computed(() => props.options?.showValue !== false)
const activeIndex = ref<number | null>(null)

const revenue = computed(() => normalized.value.series[0]?.data ?? [])
const cost = computed(() => normalized.value.series[1]?.data ?? [])
const maxValue = computed(() => Math.max(1, ...revenue.value, ...cost.value))

const rows = computed(() =>
  normalized.value.xAxis.map((name, index) => {
    const rev = revenue.value[index] ?? 0
    const cst = cost.value[index] ?? 0
    return {
      index,
      name,
      revenue: rev,
      cost: cst,
      margin: rev > 0 ? ((rev - cst) / rev) * 100 : 0,
      revWidth: (rev / maxValue.value) * 100,
      costWidth: (cst / maxValue.value) * 100,
    }
  }),
)

function pick(index: number): void {
  const row = rows.value[index]
  if (!row) return
  activeIndex.value = index
  emit('itemClick', { name: row.name, revenue: row.revenue, cost: row.cost, margin: row.margin })
}
</script>

<template>
  <div class="revenue-margin-compare">
    <div class="widget-heading">
      <h2>{{ title }}</h2>
      <div class="legend">
        <span><i class="rev"></i>{{ normalized.series[0]?.name || '业务收入' }}</span>
        <span><i class="cst"></i>{{ normalized.series[1]?.name || '业务成本' }}</span>
      </div>
    </div>
    <div v-if="loading" class="widget-tip">加载中...</div>
    <div v-else-if="error" class="widget-tip is-error">{{ error }}</div>
    <div v-else-if="rows.length === 0" class="widget-tip">暂无对比数据</div>
    <div v-else class="compare-body">
      <div class="mirror-list">
        <button
          v-for="row in rows"
          :key="row.index"
          type="button"
          class="mirror-row"
          :class="{ 'is-active': activeIndex === row.index }"
          @mouseenter="activeIndex = row.index"
          @mouseleave="activeIndex = null"
          @click.stop="pick(row.index)"
        >
          <div class="mirror-side left">
            <span v-if="showValue" class="mirror-value rev">{{ formatNumber(row.revenue, 0) }}</span>
            <div class="mirror-track left">
              <span class="mirror-fill rev" :style="{ width: `${row.revWidth}%` }"></span>
            </div>
          </div>
          <span class="mirror-name">{{ row.name }}</span>
          <div class="mirror-side right">
            <div class="mirror-track right">
              <span class="mirror-fill cst" :style="{ width: `${row.costWidth}%` }"></span>
            </div>
            <span v-if="showValue" class="mirror-value cst">{{ formatNumber(row.cost, 0) }}</span>
          </div>
          <span v-if="showMargin" class="margin-badge" :class="row.margin >= 40 ? 'is-high' : ''">
            {{ row.margin.toFixed(1) }}%
          </span>
        </button>
      </div>
      <div class="axis-caption"><span>收入 ←</span><span>毛利率</span><span>→ 成本</span></div>
    </div>
  </div>
</template>

<style scoped>
.revenue-margin-compare {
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

.legend i.rev {
  background: #4fc3ff;
}

.legend i.cst {
  background: #b39dff;
}

.compare-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

.mirror-list {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
  min-height: 0;
}

.mirror-row {
  display: flex;
  gap: 8px;
  align-items: center;
  width: 100%;
  padding: 4px 6px;
  color: inherit;
  font: inherit;
  cursor: pointer;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 4px;
  transition: background 0.2s ease, border-color 0.2s ease;
}

.mirror-row:hover,
.mirror-row.is-active {
  background: rgb(45 92 136 / 28%);
  border-color: rgb(96 176 255 / 24%);
}

.mirror-side {
  display: flex;
  flex: 1;
  gap: 6px;
  align-items: center;
  min-width: 0;
}

.mirror-track {
  flex: 1;
  height: 14px;
  min-width: 0;
  background: rgb(42 58 94 / 42%);
  border-radius: 2px;
}

.mirror-fill {
  display: block;
  height: 100%;
  border-radius: 2px;
  transition: width 0.35s ease;
}

.mirror-side.left .mirror-fill {
  margin-left: auto;
}

.mirror-fill.rev {
  background: linear-gradient(270deg, #4fc3ff, rgb(79 195 255 / 25%));
  box-shadow: 0 0 10px rgb(79 195 255 / 30%);
}

.mirror-fill.cst {
  background: linear-gradient(90deg, #b39dff, rgb(179 157 255 / 25%));
  box-shadow: 0 0 10px rgb(179 157 255 / 28%);
}

.mirror-value {
  flex: none;
  width: 36px;
  font-size: 11px;
  font-weight: 600;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
}

.mirror-value.rev {
  color: #79d8ff;
  text-align: right;
}

.mirror-value.cst {
  color: #c4b4ff;
}

.mirror-name {
  flex: none;
  width: 62px;
  color: #dceeff;
  font-size: 12px;
  font-weight: 600;
  text-align: center;
}

.margin-badge {
  flex: none;
  width: 48px;
  padding: 2px 0;
  color: #ffc86b;
  font-size: 11px;
  font-weight: 600;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
  text-align: center;
  background: rgb(255 200 107 / 10%);
  border: 1px solid rgb(255 200 107 / 25%);
  border-radius: 3px;
}

.margin-badge.is-high {
  color: #63e6be;
  background: rgb(99 230 190 / 10%);
  border-color: rgb(99 230 190 / 28%);
}

.axis-caption {
  display: flex;
  flex: none;
  justify-content: space-between;
  margin-top: 6px;
  padding: 0 60px 0 30px;
  color: #5c7b98;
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
  .mirror-row,
  .mirror-fill {
    transition: none;
  }
}
</style>
