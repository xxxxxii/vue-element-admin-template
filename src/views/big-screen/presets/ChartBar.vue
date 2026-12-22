<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import * as echarts from 'echarts'
import type { ECharts, EChartsOption } from 'echarts'
import type { ScreenComponentOptions, ScreenDataSource } from '../types'
import { useDataSource } from './useDataSource'
import { useChartResize } from './useChartResize'

interface BarSeries {
  name: string
  data: number[]
}

interface BarChartData {
  xAxis?: string[]
  series?: BarSeries[]
}

const props = withDefaults(
  defineProps<{
    title?: string
    dataSource?: ScreenDataSource | null
    options?: ScreenComponentOptions | null
  }>(),
  {
    title: '柱状图',
  },
)

const showLegend = computed(() => props.options?.showLegend !== false)
const showValue = computed(() => props.options?.showValue === true)
const barWidth = computed(() => {
  const value = Number(props.options?.barWidth ?? 30)
  return Number.isFinite(value) ? Math.min(80, Math.max(10, value)) : 30
})

const defaultData: BarChartData = {
  xAxis: ['1月', '2月', '3月', '4月', '5月', '6月'],
  series: [
    { name: '销售额', data: [320, 450, 380, 520, 410, 600] },
    { name: '利润', data: [120, 180, 150, 210, 160, 240] },
  ],
}

const chartRef = ref<HTMLDivElement | null>(null)
let chartInstance: ECharts | null = null

useChartResize(chartRef, () => chartInstance)
let resizeObserver: ResizeObserver | null = null

const { data, loading, error } = useDataSource<BarChartData>(props, defaultData)

const getOption = (): EChartsOption => {
  const chartData = data.value ?? defaultData
  const colors = ['#409eff', '#e6a23c']

  return {
    backgroundColor: 'transparent',
    title: {
      text: props.title,
      textStyle: { color: '#e0e6f0', fontSize: 14, fontWeight: 500 },
      left: 10,
      top: 5,
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(0,0,0,0.7)',
      borderColor: '#333',
      textStyle: { color: '#fff' },
    },
    legend: {
      show: showLegend.value,
      data: chartData.series?.map((series) => series.name) ?? [],
      textStyle: { color: '#999' },
      top: 5,
      right: 10,
    },
    grid: { top: 40, left: 10, right: 20, bottom: 10, containLabel: true },
    xAxis: {
      type: 'category',
      data: chartData.xAxis ?? [],
      axisLine: { lineStyle: { color: '#2a3a5e' } },
      axisLabel: { color: '#999', fontSize: 11 },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      axisLine: { show: false },
      axisLabel: { color: '#999', fontSize: 11 },
      splitLine: { lineStyle: { color: 'rgba(42,58,94,0.5)' } },
    },
    series: (chartData.series ?? []).map((series, index) => {
      const color = colors[index % colors.length] ?? '#409eff'

      return {
        name: series.name,
        type: 'bar',
        data: series.data,
        barWidth: `${barWidth.value}%`,
        label: {
          show: showValue.value,
          position: 'top',
          color: '#c6d4e6',
          fontSize: 11,
        },
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color },
            { offset: 1, color: `${color}66` },
          ]),
          borderRadius: [4, 4, 0, 0],
        },
      }
    }),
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
  <div class="preset-chart-bar">
    <div v-if="loading" class="chart-loading">加载中...</div>
    <div v-else-if="error" class="chart-error">{{ error }}</div>
    <div ref="chartRef" class="chart-ref"></div>
  </div>
</template>

<style scoped>
.preset-chart-bar {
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
