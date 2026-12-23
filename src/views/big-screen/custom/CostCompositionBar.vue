<script lang="ts">
import type { ComponentOption } from '../component-options'

export default {
  label: '成本构成堆叠',
  options: [
    { key: 'showPercent', label: '显示占比', type: 'switch', defaultValue: true },
    { key: 'showTotal', label: '显示总成本', type: 'switch', defaultValue: true },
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
  { title: '年度成本构成' },
)

const emit = defineEmits<{ itemClick: [item: { name: string; value: number; percent: number }] }>()

const defaultData: ItemsData = {
  items: [
    { name: '人力成本', value: 4200 },
    { name: '项目采购', value: 3180 },
    { name: '设备运维', value: 1860 },
    { name: '其他成本', value: 1327 },
  ],
}

const { data, loading, error } = useDataSource<unknown>(props, defaultData)
const items = computed(() => normalizeItems(data.value, defaultData).items)
const showPercent = computed(() => props.options?.showPercent !== false)
const showTotal = computed(() => props.options?.showTotal !== false)
const activeIndex = ref<number | null>(null)

const total = computed(() => items.value.reduce((sum, item) => sum + Math.max(0, item.value), 0))

const segments = computed(() =>
  items.value.map((item, index) => {
    const value = Math.max(0, item.value)
    const percent = total.value > 0 ? (value / total.value) * 100 : 0
    return {
      index,
      name: getItemName(item, `成本 ${index + 1}`),
      value,
      percent,
      color: item.color || DETAIL_PALETTE[index % DETAIL_PALETTE.length],
    }
  }),
)

function pick(index: number): void {
  const seg = segments.value[index]
  if (!seg) return
  emit('itemClick', { name: seg.name, value: seg.value, percent: seg.percent })
}
</script>

<template>
  <div class="cost-composition-bar">
    <div class="widget-heading">
      <h2>{{ title }}</h2>
      <span v-if="showTotal" class="total-tag">合计 <b>{{ formatNumber(total, 0) }}</b> 万元</span>
    </div>
    <div v-if="loading" class="widget-tip">加载中...</div>
    <div v-else-if="error" class="widget-tip is-error">{{ error }}</div>
    <div v-else-if="segments.length === 0" class="widget-tip">暂无成本数据</div>
    <div v-else class="cost-body">
      <div class="stacked-bar" role="img" :aria-label="title">
        <span
          v-for="seg in segments"
          :key="seg.index"
          class="stack-segment"
          :style="{
            width: `${seg.percent}%`,
            background: `linear-gradient(180deg, ${seg.color}, ${seg.color}99)`,
            boxShadow: activeIndex === seg.index ? `0 0 14px ${seg.color}` : 'none',
          }"
          :title="`${seg.name} ${formatNumber(seg.value, 0)} 万元`"
          @mouseenter="activeIndex = seg.index"
          @mouseleave="activeIndex = null"
          @click.stop="pick(seg.index)"
        ></span>
      </div>
      <div class="cost-cards">
        <button
          v-for="seg in segments"
          :key="seg.index"
          type="button"
          class="cost-card"
          :class="{ 'is-active': activeIndex === seg.index }"
          :style="{ '--seg-color': seg.color }"
          @mouseenter="activeIndex = seg.index"
          @mouseleave="activeIndex = null"
          @click.stop="pick(seg.index)"
        >
          <span class="seg-name"><i></i>{{ seg.name }}</span>
          <strong class="seg-value">{{ formatNumber(seg.value, 0) }}<small>万</small></strong>
          <span v-if="showPercent" class="seg-percent">{{ seg.percent.toFixed(1) }}%</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cost-composition-bar {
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
  color: #ffc86b;
  font-size: 14px;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
}

.cost-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
}

.stacked-bar {
  display: flex;
  flex: none;
  gap: 2px;
  width: 100%;
  height: 22px;
  overflow: hidden;
  background: rgb(42 58 94 / 50%);
  border: 1px solid rgb(96 176 255 / 15%);
  border-radius: 4px;
}

.stack-segment {
  display: block;
  height: 100%;
  cursor: pointer;
  transition: width 0.35s ease, box-shadow 0.2s ease, filter 0.2s ease;
}

.stack-segment:hover {
  filter: brightness(1.22);
}

.cost-cards {
  display: grid;
  flex: 1;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  min-height: 0;
}

.cost-card {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 3px;
  padding: 8px 12px;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  background: linear-gradient(135deg, rgb(29 61 91 / 55%), rgb(12 29 49 / 40%));
  border: 1px solid rgb(100 181 229 / 12%);
  border-left: 2px solid var(--seg-color);
  border-radius: 5px;
  transition: border-color 0.2s ease, background 0.2s ease, transform 0.2s ease;
}

.cost-card:hover,
.cost-card.is-active {
  background: linear-gradient(135deg, rgb(42 88 130 / 65%), rgb(16 35 58 / 48%));
  border-color: var(--seg-color);
  transform: translateY(-2px);
}

.seg-name {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  color: #93aec7;
  font-size: 11px;
}

.seg-name i {
  width: 6px;
  height: 6px;
  background: var(--seg-color);
  border-radius: 50%;
  box-shadow: 0 0 8px var(--seg-color);
}

.seg-value {
  color: var(--seg-color);
  font-size: clamp(18px, 1.5vw, 24px);
  font-weight: 700;
  font-family: 'DIN Next', 'DIN Alternate', monospace;
}

.seg-value small {
  margin-left: 3px;
  color: #7391aa;
  font-size: 10px;
  font-weight: 400;
}

.seg-percent {
  position: absolute;
  top: 8px;
  right: 10px;
  color: #7f9bb6;
  font-size: 11px;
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
  .stack-segment,
  .cost-card {
    transition: none;
  }
}
</style>
