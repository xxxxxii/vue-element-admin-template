<script lang="ts">
import type { ComponentOption } from '../component-options'

export default {
  label: '项目里程碑看板',
  options: [
    { key: 'showOwner', label: '显示负责人', type: 'switch', defaultValue: true },
    { key: 'showDeadline', label: '显示截止日期', type: 'switch', defaultValue: true },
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
  { title: '重点项目进度明细' },
)

const emit = defineEmits<{ itemClick: [item: Record<string, string | number>] }>()

const defaultData: TableData = {
  columns: [
    { key: 'project', label: '项目' },
    { key: 'owner', label: '负责人' },
    { key: 'actual', label: '实际进度' },
    { key: 'planned', label: '计划进度' },
    { key: 'milestone', label: '当前节点' },
    { key: 'deadline', label: '计划完成' },
    { key: 'status', label: '状态' },
  ],
  rows: [
    { project: '智慧园区一期', owner: '张伟', actual: '85%', planned: '90%', milestone: '验收准备', deadline: '2027-02-28', status: '进行中' },
    { project: '数据中台建设', owner: '李娜', actual: '62%', planned: '75%', milestone: '接口联调', deadline: '2027-03-31', status: '进行中' },
    { project: '设备巡检平台', owner: '王强', actual: '100%', planned: '100%', milestone: '项目验收', deadline: '2026-12-18', status: '已完成' },
    { project: '客户运营系统', owner: '赵敏', actual: '34%', planned: '55%', milestone: '功能开发', deadline: '2027-04-30', status: '延迟' },
  ],
}

const { data, loading, error } = useDataSource<unknown>(props, defaultData)
const table = computed(() => normalizeTable(data.value, defaultData))
const showOwner = computed(() => props.options?.showOwner !== false)
const showDeadline = computed(() => props.options?.showDeadline !== false)

const keys = computed(() => {
  const cols = table.value.columns.map((c) => c.key)
  const find = (...patterns: RegExp[]) => cols.find((key) => patterns.some((p) => p.test(key))) ?? ''
  return {
    project: find(/^project$|项目/) || cols[0] || '',
    owner: find(/owner|负责人/) || '',
    actual: find(/actual|实际/) || '',
    planned: find(/planned|计划进度/) || '',
    milestone: find(/milestone|节点/) || '',
    deadline: find(/deadline|计划完成/) || '',
    status: find(/status|状态/) || '',
  }
})

function progressOf(row: Record<string, string | number>): number {
  return Math.max(0, Math.min(100, parsePercent(row[keys.value.actual])))
}
</script>

<template>
  <div class="project-milestone-board">
    <div class="widget-heading">
      <h2>{{ title }}</h2>
      <span>{{ table.rows.length }} 个重点项目</span>
    </div>
    <div v-if="loading" class="widget-tip">加载中...</div>
    <div v-else-if="error" class="widget-tip is-error">{{ error }}</div>
    <div v-else-if="table.rows.length === 0" class="widget-tip">暂无项目明细</div>
    <div v-else class="milestone-list">
      <button
        v-for="(row, index) in table.rows"
        :key="index"
        type="button"
        class="milestone-card"
        :style="{ '--card-color': DETAIL_PALETTE[index % DETAIL_PALETTE.length] }"
        @click.stop="emit('itemClick', row)"
      >
        <div class="milestone-head">
          <div class="milestone-title">
            <i class="head-bar"></i>
            <span>{{ row[keys.project] }}</span>
          </div>
          <span
            v-if="keys.status && row[keys.status]"
            class="status-tag"
            :style="{ color: toneColor(statusTone(String(row[keys.status]))), borderColor: toneColor(statusTone(String(row[keys.status]))) }"
          >
            {{ row[keys.status] }}
          </span>
        </div>
        <div class="milestone-meta">
          <span v-if="showOwner && keys.owner" class="owner-chip">负责人 {{ row[keys.owner] }}</span>
          <span v-if="keys.milestone" class="node-chip">节点 · {{ row[keys.milestone] }}</span>
          <span v-if="showDeadline && keys.deadline" class="deadline-chip">截止 {{ row[keys.deadline] }}</span>
        </div>
        <div class="milestone-progress">
          <div class="progress-track">
            <span :style="{ width: `${progressOf(row)}%` }"></span>
          </div>
          <span class="progress-text">{{ row[keys.actual] }}<small v-if="keys.planned"> / 计划 {{ row[keys.planned] }}</small></span>
        </div>
      </button>
    </div>
  </div>
</template>

<style scoped>
.project-milestone-board {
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

.milestone-list {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 8px;
  justify-content: center;
  min-height: 0;
}

.milestone-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  padding: 9px 11px;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  background: linear-gradient(135deg, rgb(29 61 91 / 52%), rgb(12 29 49 / 38%));
  border: 1px solid rgb(100 181 229 / 12%);
  border-radius: 5px;
  transition: border-color 0.2s ease, background 0.2s ease, transform 0.2s ease;
}

.milestone-card:hover {
  background: linear-gradient(135deg, rgb(42 88 130 / 62%), rgb(16 35 58 / 46%));
  border-color: var(--card-color);
  transform: translateX(3px);
}

.milestone-head {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
}

.milestone-title {
  display: inline-flex;
  gap: 7px;
  align-items: center;
  color: #e2f0ff;
  font-size: 13px;
  font-weight: 600;
}

.head-bar {
  width: 3px;
  height: 13px;
  background: var(--card-color);
  border-radius: 2px;
  box-shadow: 0 0 8px var(--card-color);
}

.status-tag {
  padding: 1px 7px;
  font-size: 10px;
  border: 1px solid;
  border-radius: 3px;
}

.milestone-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 10px;
  color: #7793ad;
  font-size: 11px;
}

.owner-chip {
  color: #9ec2e6;
}

.node-chip {
  padding: 0 6px;
  color: #8fd9ff;
  background: rgb(79 195 255 / 10%);
  border-radius: 3px;
}

.deadline-chip {
  color: #6d89a5;
}

.milestone-progress {
  display: flex;
  gap: 10px;
  align-items: center;
}

.progress-track {
  flex: 1;
  height: 6px;
  overflow: hidden;
  background: rgb(42 58 94 / 62%);
  border-radius: 4px;
}

.progress-track span {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, color-mix(in srgb, var(--card-color) 35%, transparent), var(--card-color));
  border-radius: 4px;
  transition: width 0.35s ease;
}

.progress-text {
  flex: none;
  color: var(--card-color);
  font-size: 12px;
  font-weight: 600;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
}

.progress-text small {
  color: #6d89a5;
  font-size: 10px;
  font-weight: 400;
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
  .milestone-card,
  .progress-track span {
    transition: none;
  }
}
</style>
