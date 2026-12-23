<script lang="ts">
import type { ComponentOption } from '../component-options'

export default {
  label: '项目甘特双轨进度',
  options: [
    { key: 'showDeviation', label: '显示进度偏差', type: 'switch', defaultValue: true },
    { key: 'showPlanned', label: '显示计划进度轨', type: 'switch', defaultValue: true },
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
  { title: '项目实际与计划进度' },
)

const emit = defineEmits<{ itemClick: [item: { label: string; actual: number; planned: number; deviation: number }] }>()

const defaultData: SeriesData = {
  xAxis: ['智慧园区一期', '数据中台建设', '设备巡检平台', '客户运营系统'],
  series: [
    { name: '实际进度', data: [85, 62, 100, 34] },
    { name: '计划进度', data: [90, 75, 100, 55] },
  ],
}

const { data, loading, error } = useDataSource<unknown>(props, defaultData)
const normalized = computed(() => normalizeSeries(data.value, defaultData))
const showDeviation = computed(() => props.options?.showDeviation !== false)
const showPlanned = computed(() => props.options?.showPlanned !== false)
const activeIndex = ref<number | null>(null)

const actual = computed(() => normalized.value.series[0]?.data ?? [])
const planned = computed(() => normalized.value.series[1]?.data ?? [])

const rows = computed(() =>
  normalized.value.xAxis.map((label, index) => {
    const act = Math.max(0, Math.min(100, actual.value[index] ?? 0))
    const plan = Math.max(0, Math.min(100, planned.value[index] ?? 0))
    return {
      index,
      label,
      actual: act,
      planned: plan,
      deviation: act - plan,
      done: act >= 100,
    }
  }),
)

const ticks = [0, 25, 50, 75, 100]

function pick(index: number): void {
  const row = rows.value[index]
  if (!row) return
  activeIndex.value = index
  emit('itemClick', { label: row.label, actual: row.actual, planned: row.planned, deviation: row.deviation })
}
</script>

<template>
  <div class="project-schedule-compare">
    <div class="widget-heading">
      <h2>{{ title }}</h2>
      <div class="legend">
        <span><i class="actual"></i>{{ normalized.series[0]?.name || '实际进度' }}</span>
        <span v-if="showPlanned"><i class="planned"></i>{{ normalized.series[1]?.name || '计划进度' }}</span>
      </div>
    </div>
    <div v-if="loading" class="widget-tip">加载中...</div>
    <div v-else-if="error" class="widget-tip is-error">{{ error }}</div>
    <div v-else-if="rows.length === 0" class="widget-tip">暂无项目进度</div>
    <div v-else class="gantt-body">
      <div class="gantt-ticks">
        <span v-for="tick in ticks" :key="tick">{{ tick }}%</span>
      </div>
      <div class="gantt-rows">
        <button
          v-for="row in rows"
          :key="row.index"
          type="button"
          class="gantt-row"
          :class="{ 'is-active': activeIndex === row.index, 'is-done': row.done }"
          @mouseenter="activeIndex = row.index"
          @mouseleave="activeIndex = null"
          @click.stop="pick(row.index)"
        >
          <div class="gantt-label" :title="row.label">{{ row.label }}</div>
          <div class="gantt-tracks">
            <div v-if="showPlanned" class="track planned-track">
              <span class="fill planned" :style="{ width: `${row.planned}%` }"></span>
            </div>
            <div class="track actual-track">
              <span
                class="fill actual"
                :class="{ 'is-behind': row.deviation < -10 }"
                :style="{ width: `${row.actual}%` }"
              >
                <em>{{ formatNumber(row.actual, 0) }}%</em>
              </span>
            </div>
          </div>
          <span v-if="showDeviation" class="deviation" :class="row.deviation < 0 ? 'behind' : row.deviation > 0 ? 'ahead' : 'even'">
            {{ row.deviation > 0 ? '+' : '' }}{{ formatNumber(row.deviation, 0) }}%
          </span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.project-schedule-compare {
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

.legend i.actual {
  background: linear-gradient(90deg, rgb(79 195 255 / 40%), #4fc3ff);
}

.legend i.planned {
  background: rgb(255 200 107 / 65%);
}

.gantt-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

.gantt-ticks {
  display: flex;
  justify-content: space-between;
  margin: 0 0 4px 92px;
  padding-right: 54px;
  color: #5c7b98;
  font-size: 10px;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
}

.gantt-rows {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: center;
  gap: 10px;
  min-height: 0;
}

.gantt-row {
  display: flex;
  gap: 10px;
  align-items: center;
  width: 100%;
  padding: 6px 5px;
  color: inherit;
  font: inherit;
  cursor: pointer;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 4px;
  transition: background 0.2s ease, border-color 0.2s ease;
}

.gantt-row:hover,
.gantt-row.is-active {
  background: rgb(45 92 136 / 26%);
  border-color: rgb(96 176 255 / 24%);
}

.gantt-label {
  flex: none;
  width: 82px;
  overflow: hidden;
  color: #c8d9ec;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gantt-tracks {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.track {
  position: relative;
  width: 100%;
  background: rgb(42 58 94 / 52%);
  border-radius: 3px;
}

.planned-track {
  height: 5px;
}

.actual-track {
  height: 12px;
}

.fill {
  display: block;
  height: 100%;
  border-radius: 3px;
  transition: width 0.35s ease;
}

.fill.planned {
  background: linear-gradient(90deg, rgb(255 200 107 / 30%), rgb(255 200 107 / 75%));
}

.fill.actual {
  position: relative;
  background: linear-gradient(90deg, rgb(79 195 255 / 32%), #4fc3ff);
  box-shadow: 0 0 10px rgb(79 195 255 / 25%);
}

.fill.actual.is-behind {
  background: linear-gradient(90deg, rgb(255 143 143 / 30%), #ff9b9b);
  box-shadow: 0 0 10px rgb(255 143 143 / 28%);
}

.is-done .fill.actual {
  background: linear-gradient(90deg, rgb(99 230 190 / 35%), #63e6be);
  box-shadow: 0 0 10px rgb(99 230 190 / 30%);
}

.fill.actual em {
  position: absolute;
  top: 50%;
  right: 5px;
  color: #061524;
  font-size: 10px;
  font-style: normal;
  font-weight: 700;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
  transform: translateY(-50%);
}

.deviation {
  flex: none;
  width: 48px;
  font-size: 11px;
  font-weight: 600;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
  text-align: right;
}

.deviation.behind {
  color: #ff8f8f;
}

.deviation.ahead {
  color: #63e6be;
}

.deviation.even {
  color: #8ba6bf;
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
  .gantt-row,
  .fill {
    transition: none;
  }
}
</style>
