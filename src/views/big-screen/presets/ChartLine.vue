<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import * as echarts from 'echarts'
import type { ECharts, EChartsOption } from 'echarts'
import type { ScreenComponentOptions, ScreenDataSource } from '../types'
import { useDataSource } from './useDataSource'
import { useChartResize } from './useChartResize'

interface LineSeries {
  name: string
  data: number[]
}

interface LineChartData {
  xAxis?: string[]
  series?: LineSeries[]
}

const props = withDefaults(
  defineProps<{
    title?: string
    dataSource?: ScreenDataSource | null
    options?: ScreenComponentOptions | null
  }>(),
  {
    title: '折线图',
  },
)

const smooth = computed(() => props.options?.smooth !== false)
const showArea = computed(() => props.options?.area !== false)
const showLegend = computed(() => props.options?.showLegend !== false)

const defaultData: LineChartData = {
  xAxis: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
  series: [
    { name: '收入', data: [820, 932, 901, 934, 1290, 1330, 1320, 1450, 1200, 980, 860, 950] },
    { name: '支出', data: [620, 732, 701, 734, 1090, 1130, 1120, 1250, 1000, 780, 660, 750] },
  ],
}

const chartRef = ref<HTMLDivElement | null>(null)
let chartInstance: ECharts | null = null

useChartResize(chartRef, () => chartInstance)
let resizeObserver: ResizeObserver | null = null

const { data, loading, error } = useDataSource<LineChartData>(props, defaultData)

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
      boundaryGap: false,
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
    series: (chartData.series ?? []).map((series, index) => ({
      name: series.name,
      type: 'line',
      smooth: smooth.value,
      data: series.data,
      lineStyle: { width: 2 },
      areaStyle: showArea.value
        ? {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              {
                offset: 0,
                color: index === 0 ? 'rgba(64,158,255,0.3)' : 'rgba(103,194,58,0.3)',
              },
              { offset: 1, color: 'transparent' },
            ]),
          }
        : undefined,
      itemStyle: { color: index === 0 ? '#409eff' : '#67c23a' },
    })),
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
  <div class="preset-chart-line">
    <div v-if="loading" class="chart-loading">加载中...</div>
    <div v-else-if="error" class="chart-error">{{ error }}</div>
    <div ref="chartRef" class="chart-ref"></div>
  </div>
</template>

<style scoped>
.preset-chart-line {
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
