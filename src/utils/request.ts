import axios, {
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import { ElMessage } from 'element-plus'

import { getToken, removeToken } from './auth'

/** 后端统一响应结构 */
export interface ApiResult<T = unknown> {
  code: number
  message: string
  data: T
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
        removeToken()
        import('@/router').then(({ default: r }) => r.push('/login'))
      }
      return Promise.reject(new Error(res.message || 'Error'))
    }
    return res as unknown as AxiosResponse
  },
  (error) => {
    const message = error?.response?.data?.message || error.message || '网络异常，请稍后重试'
    ElMessage.error(message)
    return Promise.reject(error)
  },
)

/**
 * 类型化的请求方法：返回已解包的 data。
 * 业务层只关心数据，错误已在拦截器中统一提示。
 */
export function request<T = unknown>(config: AxiosRequestConfig): Promise<T> {
  return service(config).then((res) => (res as unknown as ApiResult<T>).data)
}

export default service
