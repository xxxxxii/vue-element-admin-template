import { onUnmounted, ref, shallowRef, watch } from 'vue'
import type { ScreenDataSource } from '../types'

interface DataSourceProps {
  dataSource?: ScreenDataSource | null
}

const getErrorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error))

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

export function useDataSource<T>(props: DataSourceProps, defaultData: T) {
  const data = shallowRef<T>(defaultData)
  const loading = ref(false)
  const error = ref<string | null>(null)
  let timer: number | null = null
  let controller: AbortController | null = null

  const useDefaultData = () => {
    data.value = defaultData
    loading.value = false
    error.value = null
  }

  const fetchData = async (): Promise<void> => {
    // 取消上一次未完成的请求，避免定时刷新时旧响应覆盖新数据
    controller?.abort()
    controller = new AbortController()
    const { signal } = controller
    const source = props.dataSource

    if (!source || source.type === 'mock') {
      useDefaultData()
      return
    }

    if (source.type === 'json' && source.json) {
      try {
        loading.value = true
        const parsed: unknown = JSON.parse(source.json)
        data.value = parsed as T
        error.value = null
      } catch (cause) {
        console.error('JSON 数据解析失败:', cause)
        error.value = `JSON 解析失败: ${getErrorMessage(cause)}`
        data.value = defaultData
      } finally {
        loading.value = false
      }
      return
    }

    if (source.type === 'api' && source.api) {
      try {
        loading.value = true
        const method = (source.method || 'GET').toUpperCase()
        const options: RequestInit = {
          method,
          signal,
          headers: {
            'Content-Type': 'application/json',
            ...source.headers,
          },
        }

        if (method === 'POST' && source.body) {
          options.body = source.body
        }

        const response = await fetch(source.api, options)
        if (!response.ok) throw new Error(`HTTP ${response.status}`)

        const result: unknown = await response.json()
        if (signal.aborted) return
        const responseData = isRecord(result) && result.data !== undefined ? result.data : result
        data.value = responseData as T
        error.value = null
      } catch (cause) {
        if (signal.aborted) return
        console.error('API 请求失败:', cause)
        error.value = `API 请求失败: ${getErrorMessage(cause)}`
        data.value = defaultData
      } finally {
        if (!signal.aborted) loading.value = false
      }
      return
    }

    useDefaultData()
  }

  const stopAutoRefresh = () => {
    if (timer !== null) {
      window.clearInterval(timer)
      timer = null
    }
  }

  const startAutoRefresh = () => {
    stopAutoRefresh()
    const interval = props.dataSource?.refreshInterval
    if (interval && interval > 0) {
      timer = window.setInterval(() => {
        void fetchData()
      }, interval * 1000)
    }
  }

  void fetchData()
  startAutoRefresh()

  watch(
    () => props.dataSource,
    () => {
      void fetchData()
      startAutoRefresh()
    },
    { deep: true },
  )

  onUnmounted(() => {
    stopAutoRefresh()
    controller?.abort()
  })

  return {
    data,
    loading,
    error,
    refresh: fetchData,
  }
}
