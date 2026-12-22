import { normalizeScreens } from './model'
import type { BigScreen } from './types'

const STORAGE_KEY = 'big-screen:list'

const readCachedScreens = (): BigScreen[] | null => {
  const cached = localStorage.getItem(STORAGE_KEY)
  if (cached === null) return null
  const parsed = JSON.parse(cached) as unknown
  return Array.isArray(parsed) ? normalizeScreens(parsed) : null
}

const fetchScreensJson = async (): Promise<BigScreen[]> => {
  const response = await fetch(`${import.meta.env.BASE_URL}screens.json`, { cache: 'no-store' })
  if (!response.ok) throw new Error(`加载大屏配置失败（HTTP ${response.status}）`)
  const data = (await response.json()) as unknown
  if (!Array.isArray(data)) throw new TypeError('大屏配置必须是数组')
  return normalizeScreens(data)
}

export async function loadBigScreens(): Promise<BigScreen[]> {
  // 开发环境以 screens.json 为准：它是大屏配置的源文件，避免浏览器旧缓存覆盖最新配置
  if (import.meta.env.DEV) {
    try {
      return await fetchScreensJson()
    } catch {
      // 静态文件不可用时回退到本地缓存
    }
  }

  try {
    const cached = readCachedScreens()
    if (cached) return cached
  } catch {
    localStorage.removeItem(STORAGE_KEY)
  }

  return fetchScreensJson()
}

/** 写入文件/缓存时只保留版本结构，避免扁平投影字段重复膨胀 */
const toSerializableScreens = (screens: BigScreen[]) =>
  screens.map((screen) => ({
    id: screen.id,
    name: screen.name,
    isMainScreen: screen.isMainScreen,
    version: screen.version,
    versions: screen.versions,
  }))

/** 始终保存到本地缓存；开发服务器可用时同步写入 public/screens.json。 */
export async function saveBigScreens(screens: BigScreen[]): Promise<boolean> {
  const payload = JSON.stringify(toSerializableScreens(screens), null, 2)
  localStorage.setItem(STORAGE_KEY, payload)

  try {
    const response = await fetch('/api/screens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
    })
    if (!response.ok) return false
    const result = (await response.json()) as unknown
    return (
      result !== null &&
      typeof result === 'object' &&
      'success' in result &&
      (result as { success?: unknown }).success === true
    )
  } catch {
    return false
  }
}
