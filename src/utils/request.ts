import axios, {
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import { ElMessage } from 'element-plus'

import {
  createApiQueryKey,
  getApiResource,
  invalidateApiQueries,
  API_QUERY_STALE_TIME,
  queryClient,
} from '@/query/client'
import { getToken, removeToken } from './auth'
import { shouldUseMock } from './mock-config'

/** 后端统一响应结构 */
export interface ApiResult<T = unknown> {
  code: number
  message: string
  data: T
}

export interface RequestOptions {
  /** 忽略新鲜缓存，重新请求 */
  force?: boolean
}

/** 统一的 axios 实例 */
export const service: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15000,
})

// 请求拦截：附加 token
service.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    if (import.meta.env.DEV && shouldUseMock()) {
      config.baseURL = '/api'
      config.headers['X-Use-Mock'] = 'true'
    }
    return config
  },
  (error) => Promise.reject(error),
)

// 响应拦截：统一解包 & 错误处理
service.interceptors.response.use(
  (response) => {
    // 二进制流直接放行
    if (response.config.responseType === 'blob') {
      return response
    }
    const res = response.data as ApiResult
    if (res.code !== 0 && res.code !== 200) {
      ElMessage.error(res.message || '请求失败')
      // 401 未授权：清理 token 并跳转登录页（动态引入 router 避免循环依赖）
      if (res.code === 401) {
        queryClient.clear()
        removeToken()
        import('@/router').then(({ default: r }) => r.push('/login'))
      }
      return Promise.reject(new Error(res.message || 'Error'))
    }
    return res as unknown as AxiosResponse
  },
  (error) => {
    if (axios.isCancel(error)) return Promise.reject(error)
    const message = error?.response?.data?.message || error.message || '网络异常，请稍后重试'
    ElMessage.error(message)
    return Promise.reject(error)
  },
)

/**
 * 类型化的请求方法：返回已解包的 data。
 * GET 请求由 TanStack Query 缓存并去重；写请求成功后失效相关资源缓存。
 */
export function request<T = unknown>(
  config: AxiosRequestConfig,
  options: RequestOptions = {},
): Promise<T> {
  const method = (config.method ?? 'get').toLowerCase()
  const url = config.url ?? ''

  if (method === 'get' && config.responseType !== 'blob') {
    return queryClient.fetchQuery({
      queryKey: createApiQueryKey(url, config.params),
      staleTime: options.force ? 0 : API_QUERY_STALE_TIME,
      queryFn: async ({ signal }) => {
        const res = await service({ ...config, signal })
        return (res as unknown as ApiResult<T>).data
      },
    })
  }

  return service(config).then(async (res) => {
    if (method !== 'get') await invalidateApiQueries(getApiResource(url))
    return (res as unknown as ApiResult<T>).data
  })
}

export default service
