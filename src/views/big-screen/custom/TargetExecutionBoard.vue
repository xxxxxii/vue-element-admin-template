<script lang="ts">
import type { ComponentOption } from '../component-options'

export default {
  label: '目标执行看板',
  options: [
    { key: 'showDepartment', label: '显示责任部门', type: 'switch', defaultValue: true },
    { key: 'showStatus', label: '显示状态标签', type: 'switch', defaultValue: true },
  ] satisfies ComponentOption[],
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import type { ScreenComponentOptions, ScreenDataSource } from '../types'
import { useDataSource } from '../presets/useDataSource'
import { DETAIL_PALETTE, normalizeTable, parsePercent, statusTone, toneColor, type TableData } from './detail-utils'

const props = withDefaults(
  defineProps<{
    title?: string
    dataSource?: ScreenDataSource | null
    options?: ScreenComponentOptions | null
  }>(),
  { title: '目标执行明细' },
)

const emit = defineEmits<{ itemClick: [item: Record<string, string | number>] }>()

const defaultData: TableData = {
  columns: [
    { key: 'target', label: '目标' },
    { key: 'current', label: '当前完成' },
    { key: 'goal', label: '年度目标' },
    { key: 'rate', label: '完成率' },
    { key: 'department', label: '责任部门' },
    { key: 'status', label: '状态' },
  ],
  rows: [
    { target: '年度营收', current: '12967 万元', goal: '16625 万元', rate: '78%', department: '财务部', status: '进行中' },
    { target: '客户增长', current: '320 家', goal: '500 家', rate: '64%', department: '市场部', status: '待提升' },
    { target: '项目交付', current: '46 个', goal: '50 个', rate: '92%', department: '交付部', status: '推进良好' },
    { target: '回款率', current: '51%', goal: '100%', rate: '51%', department: '财务部', status: '重点预警' },
  ],
}

const { data, loading, error } = useDataSource<unknown>(props, defaultData)
const table = computed(() => normalizeTable(data.value, defaultData))
const showDepartment = computed(() => props.options?.showDepartment !== false)
const showStatus = computed(() => props.options?.showStatus !== false)

const keys = computed(() => {
  const cols = table.value.columns.map((c) => c.key)
  const find = (...patterns: RegExp[]) =>
    cols.find((key) => patterns.some((p) => p.test(key))) ?? ''
  return {
    name: find(/^target$|目标|项目/) || cols[0] || '',
    current: find(/current|当前/) || cols[1] || '',
    goal: find(/goal|年度目标/) || cols[2] || '',
    rate: find(/rate|完成率/) || cols[3] || '',
    department: find(/department|部门/) || '',
    status: find(/status|状态/) || '',
  }
})

function rateOf(row: Record<string, string | number>): number {
  return Math.max(0, Math.min(100, parsePercent(row[keys.value.rate])))
}
</script>

<template>
  <div class="target-execution-board">
    <div class="widget-heading">
      <h2>{{ title }}</h2>
      <span>{{ table.rows.length }} 项考核目标</span>
    </div>
    <div v-if="loading" class="widget-tip">加载中...</div>
    <div v-else-if="error" class="widget-tip is-error">{{ error }}</div>
    <div v-else-if="table.rows.length === 0" class="widget-tip">暂无执行明细</div>
    <div v-else class="board-list">
      <button
        v-for="(row, index) in table.rows"
        :key="index"
        type="button"
        class="board-row"
        :style="{ '--row-color': DETAIL_PALETTE[index % DETAIL_PALETTE.length] }"
        @click.stop="emit('itemClick', row)"
      >
        <div class="board-main">
          <div class="board-title">
            <i class="title-dot"></i>
            <span class="board-name">{{ row[keys.name] }}</span>
            <span
              v-if="showStatus && keys.status && row[keys.status]"
              class="status-tag"
              :style="{ color: toneColor(statusTone(String(row[keys.status]))), borderColor: toneColor(statusTone(String(row[keys.status]))) }"
            >
              {{ row[keys.status] }}
            </span>
          </div>
          <div class="board-meta">
            <span>当前 <b>{{ row[keys.current] }}</b></span>
            <span class="sep">/</span>
            <span>目标 <b>{{ row[keys.goal] }}</b></span>
            <span v-if="showDepartment && keys.department" class="department">{{ row[keys.department] }}</span>
          </div>
        </div>
        <div class="board-rate">
          <strong>{{ row[keys.rate] }}</strong>
          <div class="rate-track"><span :style="{ width: `${rateOf(row)}%` }"></span></div>
        </div>
      </button>
    </div>
  </div>
</template>

<style scoped>
.target-execution-board {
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

.board-list {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 8px;
  justify-content: center;
  min-height: 0;
}

.board-row {
  display: flex;
  gap: 12px;
  align-items: center;
  width: 100%;
  padding: 9px 12px;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  background: linear-gradient(90deg, rgb(29 61 91 / 50%), rgb(12 29 49 / 32%));
  border: 1px solid rgb(100 181 229 / 12%);
  border-left: 2px solid var(--row-color);
  border-radius: 5px;
  transition: background 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
}

.board-row:hover {
  background: linear-gradient(90deg, rgb(42 88 130 / 60%), rgb(16 35 58 / 44%));
  border-color: var(--row-color);
  transform: translateX(3px);
}

.board-main {
  flex: 1;
  min-width: 0;
}

.board-title {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.title-dot {
  width: 7px;
  height: 7px;
  background: var(--row-color);
  border-radius: 50%;
  box-shadow: 0 0 8px var(--row-color);
}

.board-name {
  color: #e2f0ff;
  font-size: 13px;
  font-weight: 600;
}

.status-tag {
  padding: 1px 6px;
  font-size: 10px;
  border: 1px solid;
  border-radius: 3px;
}

.board-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  margin-top: 4px;
  color: #7793ad;
  font-size: 11px;
}

.board-meta b {
  color: #b7d3ea;
  font-weight: 600;
}

.board-meta .sep {
  color: #405e78;
}

.department {
  margin-left: 6px;
  padding: 1px 7px;
  color: #8fb8ff;
  background: rgb(64 158 255 / 10%);
  border-radius: 3px;
}

.board-rate {
  flex: none;
  width: 78px;
  text-align: right;
}

.board-rate strong {
  color: var(--row-color);
  font-size: 17px;
  font-weight: 700;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
}

.rate-track {
  height: 4px;
  margin-top: 5px;
  overflow: hidden;
  background: rgb(42 58 94 / 65%);
  border-radius: 4px;
}

.rate-track span {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, color-mix(in srgb, var(--row-color) 40%, transparent), var(--row-color));
  border-radius: 4px;
  transition: width 0.35s ease;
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
  .board-row,
  .rate-track span {
    transition: none;
  }
}
</style>
