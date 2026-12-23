<script lang="ts">
import type { ComponentOption } from '../component-options'

export default {
  label: '运营详情标题',
  options: [
    { key: 'showContext', label: '显示跳转参数', type: 'switch', defaultValue: true },
    { key: 'showBack', label: '显示返回按钮', type: 'switch', defaultValue: true },
  ] satisfies ComponentOption[],
}
</script>

<script setup lang="ts">
import { computed, inject } from 'vue'
import { navigateToScreenKey, screenQueryKey } from '../context'
import type { ScreenComponentOptions } from '../types'

const props = withDefaults(
  defineProps<{
    title?: string
    options?: ScreenComponentOptions | null
  }>(),
  {
    title: '运营数据详情',
  },
)

const screenQuery = inject(screenQueryKey, null)
const navigateToScreen = inject(navigateToScreenKey, null)

const source = computed(() => screenQuery?.value.source || '运营数据概览')
const region = computed(() => screenQuery?.value.region || screenQuery?.value.name || '全国')
const period = computed(() => screenQuery?.value.period || '本年度')
const topic = computed(() => screenQuery?.value.topic || '经营分析')
const selectedValue = computed(() => screenQuery?.value.value || '')
const selectedUnit = computed(() => screenQuery?.value.unit || '')
const showContext = computed(() => props.options?.showContext !== false)
const showBack = computed(() => props.options?.showBack !== false)

function goBack(): void {
  navigateToScreen?.('screen-operations-demo')
}
</script>

<template>
  <div class="operation-detail-header">
    <div class="title-group">
      <span class="eyebrow">OPERATION ANALYTICS</span>
      <div class="title-row">
        <h1>{{ title }}</h1>
        <span v-if="showContext" class="context-badge">{{ region }} · {{ period }}</span>
      </div>
      <p v-if="showContext" class="context-text">
        来源：{{ source }}<span class="divider">/</span>{{ topic }}
        <template v-if="selectedValue">
          <span class="divider">/</span>排行指标：{{ selectedValue }}{{ selectedUnit }}
        </template>
      </p>
    </div>
    <button v-if="showBack && navigateToScreen" type="button" class="back-button" @click.stop="goBack">
      <span aria-hidden="true">←</span>
      返回概览
    </button>
  </div>
</template>

<style scoped>
.operation-detail-header {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: 100%;
  padding: 18px 28px;
  overflow: hidden;
  box-sizing: border-box;
  background:
    linear-gradient(90deg, rgb(39 126 194 / 16%), transparent 55%),
    linear-gradient(180deg, rgb(17 39 68 / 96%), rgb(8 22 40 / 96%));
}

.operation-detail-header::after {
  position: absolute;
  right: 28px;
  bottom: 0;
  left: 28px;
  height: 1px;
  background: linear-gradient(90deg, #42bffc, rgb(66 191 252 / 5%));
  content: '';
}

.title-group {
  min-width: 0;
}

.eyebrow {
  display: block;
  margin-bottom: 5px;
  color: #5f89ad;
  font-size: 10px;
  letter-spacing: 3px;
}

.title-row {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  align-items: center;
}

h1 {
  margin: 0;
  color: #ecf7ff;
  font-size: 28px;
  font-weight: 600;
  letter-spacing: 2px;
}

.context-badge {
  padding: 4px 10px;
  color: #79d8ff;
  font-size: 12px;
  background: rgb(40 157 217 / 12%);
  border: 1px solid rgb(80 193 244 / 24%);
  border-radius: 4px;
}

.context-text {
  margin: 8px 0 0;
  color: #8da9c2;
  font-size: 12px;
}

.divider {
  margin: 0 10px;
  color: #405e78;
}

.back-button {
  display: inline-flex;
  flex: none;
  gap: 8px;
  align-items: center;
  padding: 9px 16px;
  color: #bceaff;
  font-size: 13px;
  cursor: pointer;
  background: rgb(34 122 174 / 14%);
  border: 1px solid rgb(88 190 236 / 35%);
  border-radius: 5px;
  transition: background 0.2s ease, border-color 0.2s ease;
}

.back-button:hover {
  background: rgb(34 122 174 / 28%);
  border-color: rgb(88 190 236 / 65%);
}

.back-button:focus-visible {
  outline: 2px solid #67c8ff;
  outline-offset: 3px;
}

@media (prefers-reduced-motion: reduce) {
  .back-button {
    transition: none;
  }
}
</style>
