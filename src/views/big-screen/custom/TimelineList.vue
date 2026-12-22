<script lang="ts">
import type { ComponentOption } from '../component-options'

export default {
  label: '动态时间线',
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
    { key: 'showTime', label: '显示时间', type: 'switch', defaultValue: true },
  ] satisfies ComponentOption[],
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import type { ScreenComponentOptions, ScreenDataSource } from '../types'
import { useDataSource } from '../presets/useDataSource'

type TimelineStatus = 'success' | 'warning' | 'danger' | 'info'

interface TimelineItem {
  time: string
  title: string
  description?: string
  status?: TimelineStatus
}

interface TimelineData {
  items?: TimelineItem[]
}

const props = withDefaults(
  defineProps<{
    title?: string
    dataSource?: ScreenDataSource | null
    options?: ScreenComponentOptions | null
  }>(),
  {
    title: '实时动态',
  },
)

const defaultData: TimelineData = {
  items: [
    { time: '09:42', title: '华东区订单突破 1,000 单', description: '环比增长 12%', status: 'success' },
    { time: '09:18', title: '华南区库存低于安全阈值', description: '请及时补货', status: 'warning' },
    { time: '08:55', title: '系统完成每日数据同步', status: 'info' },
    { time: '08:30', title: '西北区回款延迟', description: '延迟 3 天', status: 'danger' },
  ],
}

const { data, loading, error } = useDataSource<TimelineData>(props, defaultData)

const items = computed(() => data.value?.items ?? defaultData.items ?? [])
const visibleItems = computed(() => {
  const limit = Number(props.options?.maxItems ?? 0)
  return Number.isFinite(limit) && limit > 0 ? items.value.slice(0, limit) : items.value
})
const showTime = computed(() => props.options?.showTime !== false)
</script>

<template>
  <div class="custom-timeline">
    <div v-if="title" class="widget-title">{{ title }}</div>
    <div v-if="loading" class="widget-tip">加载中...</div>
    <div v-else-if="error" class="widget-tip is-error">{{ error }}</div>
    <div v-else class="timeline-body">
      <div
        v-for="(item, index) in visibleItems"
        :key="`${item.time}-${index}`"
        class="timeline-item"
        :class="`status-${item.status || 'info'}`"
      >
        <div class="timeline-axis">
          <span class="timeline-dot"></span>
          <span v-if="index < visibleItems.length - 1" class="timeline-line"></span>
        </div>
        <div class="timeline-content">
          <div class="timeline-head">
            <span v-if="showTime" class="timeline-time">{{ item.time }}</span>
            <span class="timeline-title">{{ item.title }}</span>
          </div>
          <div v-if="item.description" class="timeline-desc">{{ item.description }}</div>
        </div>
      </div>
      <div v-if="visibleItems.length === 0" class="widget-tip">暂无数据</div>
    </div>
  </div>
</template>

<style scoped>
.custom-timeline {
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

.timeline-body {
  flex: 1;
  min-height: 0;
  overflow: auto;
}

.timeline-item {
  display: flex;
  gap: 10px;
}

.timeline-axis {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  width: 12px;
}

.timeline-dot {
  flex: none;
  width: 8px;
  height: 8px;
  margin-top: 5px;
  background: #409eff;
  border: 2px solid rgb(64 158 255 / 30%);
  border-radius: 50%;
}

.timeline-line {
  flex: 1;
  width: 1px;
  min-height: 18px;
  background: linear-gradient(180deg, rgb(64 158 255 / 45%), rgb(64 158 255 / 5%));
}

.timeline-content {
  flex: 1;
  min-width: 0;
  padding-bottom: 12px;
}

.timeline-head {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
}

.timeline-time {
  flex: none;
  color: #7f95b3;
  font-size: 11px;
  font-family: 'DIN Alternate', 'Helvetica Neue', monospace;
}

.timeline-title {
  overflow: hidden;
  color: #d8e4f3;
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.timeline-desc {
  margin-top: 3px;
  overflow: hidden;
  color: #8fa6c4;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.status-success .timeline-dot {
  background: #67c23a;
  border-color: rgb(103 194 58 / 30%);
}

.status-warning .timeline-dot {
  background: #e6a23c;
  border-color: rgb(230 162 60 / 30%);
}

.status-danger .timeline-dot {
  background: #f56c6c;
  border-color: rgb(245 108 108 / 30%);
}

.status-success .timeline-line {
  background: linear-gradient(180deg, rgb(103 194 58 / 45%), rgb(103 194 58 / 5%));
}

.status-warning .timeline-line {
  background: linear-gradient(180deg, rgb(230 162 60 / 45%), rgb(230 162 60 / 5%));
}

.status-danger .timeline-line {
  background: linear-gradient(180deg, rgb(245 108 108 / 45%), rgb(245 108 108 / 5%));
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
</style>
