import { onMounted, onUnmounted, type Ref } from 'vue'
import type { ECharts } from 'echarts'

/** 监听图表容器尺寸变化（弹窗、缩放、隐藏后显示等场景），自动 resize */
export function useChartResize(
  container: Ref<HTMLElement | null>,
  getChart: () => ECharts | null,
): void {
  let observer: ResizeObserver | null = null

  onMounted(() => {
    if (!container.value) return
    observer = new ResizeObserver(() => {
      getChart()?.resize()
    })
    observer.observe(container.value)
  })

  onUnmounted(() => {
    observer?.disconnect()
    observer = null
  })
}
