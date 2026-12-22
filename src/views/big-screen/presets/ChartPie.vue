<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import * as echarts from 'echarts'
import type { ECharts, EChartsOption } from 'echarts'
import type { ScreenComponentOptions, ScreenDataSource } from '../types'
import { useDataSource } from './useDataSource'
import { useChartResize } from './useChartResize'

interface PieItem {
  name: string
  value: number
}

interface PieChartData {
  items?: PieItem[]
}

const props = withDefaults(
  defineProps<{
    title?: string
    dataSource?: ScreenDataSource | null
    options?: ScreenComponentOptions | null
  }>(),
  {
    title: '饼图',
  },
)

const showLegend = computed(() => props.options?.showLegend !== false)
const ring = computed(() => props.options?.ring !== false)
const showLabel = computed(() => props.options?.showLabel === true)

const defaultData: PieChartData = {
  items: [
    { name: '直接访问', value: 335 },
    { name: '邮件营销', value: 210 },
    { name: '联盟广告', value: 274 },
    { name: '视频广告', value: 235 },
    { name: '搜索引擎', value: 500 },
  ],
}

const chartRef = ref<HTMLDivElement | null>(null)
let chartInstance: ECharts | null = null

useChartResize(chartRef, () => chartInstance)
let resizeObserver: ResizeObserver | null = null

const { data, loading, error } = useDataSource<PieChartData>(props, defaultData)

const getOption = (): EChartsOption => {
  const chartData = data.value ?? defaultData

  return {
    backgroundColor: 'transparent',
    title: {
      text: props.title,
      textStyle: { color: '#e0e6f0', fontSize: 14, fontWeight: 500 },
      left: 10,
      top: 5,
    },
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(0,0,0,0.7)',
      borderColor: '#333',
      textStyle: { color: '#fff' },
      formatter: '{b}: {c} ({d}%)',
    },
    legend: {
      show: showLegend.value,
      type: 'scroll',
      orient: 'vertical',
      right: 10,
      top: 'center',
      textStyle: { color: '#999', fontSize: 12 },
    },
    series: [
      {
        type: 'pie',
        radius: ring.value ? ['40%', '70%'] : ['0%', '70%'],
        center: ['40%', '55%'],
        avoidLabelOverlap: false,
        itemStyle: { borderRadius: 6, borderColor: '#1a1a2e', borderWidth: 2 },
        label: {
          show: showLabel.value,
          color: '#c6d4e6',
          fontSize: 12,
          formatter: '{b}\n{d}%',
        },
        emphasis: { label: { show: true, fontSize: 14, fontWeight: 'bold', color: '#fff' } },
        labelLine: { show: showLabel.value },
        data: chartData.items ?? [],
        color: ['#409eff', '#67c23a', '#e6a23c', '#f56c6c', '#909399', '#9b59b6', '#1abc9c'],
      },
    ],
  }
}

const initChart = () => {
  if (!chartRef.value || chartInstance) return
  chartInstance = echarts.init(chartRef.value)
  chartInstance.setOption(getOption())
}

const handleResize = () => chartInstance?.resize()

onMounted(() => {
  initChart()
  window.addEventListener('resize', handleResize)

  if (chartRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(handleResize)
    resizeObserver.observe(chartRef.value)
  }
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  resizeObserver?.disconnect()
  resizeObserver = null
  chartInstance?.dispose()
  chartInstance = null
})

watch(
  [data, () => props.title, () => props.options],
  () => {
    chartInstance?.setOption(getOption(), true)
  },
  { deep: true },
)
</script>

<template>
  <div class="preset-chart-pie">
    <div v-if="loading" class="chart-loading">加载中...</div>
    <div v-else-if="error" class="chart-error">{{ error }}</div>
    <div ref="chartRef" class="chart-ref"></div>
  </div>
</template>

<style scoped>
.preset-chart-pie {
  width: 100%;
  height: 100%;
  min-height: 0;
  position: relative;
}

.chart-ref {
  width: 100%;
  height: 100%;
}

.chart-loading,
.chart-error {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: #999;
  font-size: 13px;
  z-index: 1;
}

.chart-error {
  color: #f56c6c;
}
</style>
