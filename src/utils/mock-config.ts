const MOCK_PREF_KEY = 'app-use-mock'

/**
 * 读取运行时持久化的 mock 偏好。
 * 返回 null 表示用户未手动设置，应回退到环境变量默认值。
 */
export function getMockPreference(): boolean | null {
  const value = localStorage.getItem(MOCK_PREF_KEY)
  if (value === 'true') return true
  if (value === 'false') return false
  return null
}

/** 持久化运行时 mock 偏好 */
export function setMockPreference(value: boolean): void {
  localStorage.setItem(MOCK_PREF_KEY, String(value))
}

/**
 * 综合判断当前是否启用 mock：
 * 1. 生产环境（import.meta.env.DEV === false）恒为 false，保证不打包/不启用 mock
 * 2. 开发环境优先使用用户运行时持久化的偏好
 * 3. 未设置偏好时回退到环境变量 VITE_USE_MOCK（默认 true）
 */
export function shouldUseMock(): boolean {
  if (!import.meta.env.DEV) return false
  const preference = getMockPreference()
  if (preference !== null) return preference
  return import.meta.env.VITE_USE_MOCK !== 'false'
}
