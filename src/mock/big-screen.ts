import type { ApiResult } from '@/utils/request'
import {
  cloneBigScreen,
  markVersionEnabled,
  markVersionPublished,
  normalizeScreens,
} from '@/views/big-screen/model'
import type { BigScreen } from '@/views/big-screen/types'

import seedScreens from '../../public/screens.json'
import { withMockDelay } from './utils'

const ok = <T>(data: T): ApiResult<T> => ({ code: 0, message: 'ok', data })
const fail = (message: string, code = 2001): ApiResult<null> => ({ code, message, data: null })

/** 开发环境内存态：以 public/screens.json 为初始数据，重启 dev server 后复位 */
let screens: BigScreen[] = normalizeScreens(seedScreens)

const VERSION_ACTION = /\/big-screens\/([^/]+)\/versions\/([^/]+)\/(publish|enable)$/
const SCREEN_ID = /\/big-screens\/([^/]+)$/

const decode = (value: string | undefined): string => (value ? decodeURIComponent(value) : '')

const visibleScreens = (): BigScreen[] =>
  screens.filter((screen) =>
    screen.versions.some((version) => version.published && version.enabled),
  )

export async function handleBigScreenMock(request: Request): Promise<ApiResult | null> {
  const { pathname } = new URL(request.url)
  if (!pathname.includes('/big-screens')) return null

  // 版本发布 / 启用
  const versionAction = VERSION_ACTION.exec(pathname)
  if (request.method === 'PUT' && versionAction) {
    const screenId = decode(versionAction[1])
    const version = decode(versionAction[2])
    const action = versionAction[3]
    const screen = screens.find((item) => item.id === screenId)
    if (!screen) return withMockDelay(fail(`大屏不存在：${screenId}`))

    if (action === 'publish') {
      markVersionPublished(screen, version)
      return withMockDelay(ok(cloneBigScreen(screen)))
    }

    if (!markVersionEnabled(screen, version)) {
      return withMockDelay(fail(`版本 ${version} 尚未发布，无法启用`, 2002))
    }
    return withMockDelay(ok(cloneBigScreen(screen)))
  }

  // 线上展示：仅返回存在已发布且启用版本的大屏
  if (request.method === 'GET' && pathname.endsWith('/big-screens/display')) {
    return withMockDelay(ok(visibleScreens().map(cloneBigScreen)))
  }

  // 列表
  if (request.method === 'GET' && pathname.endsWith('/big-screens')) {
    return withMockDelay(ok(screens.map(cloneBigScreen)))
  }

  // 批量覆盖（导入 JSON）
  if (request.method === 'PUT' && pathname.endsWith('/big-screens')) {
    const body = (await request.json()) as unknown
    screens = normalizeScreens(body)
    return withMockDelay(ok(screens.map(cloneBigScreen)))
  }

  // 新建
  if (request.method === 'POST' && pathname.endsWith('/big-screens')) {
    const body = (await request.json()) as unknown
    const screen = normalizeScreens([body])[0]
    if (!screen) return withMockDelay(fail('大屏配置格式不正确'))
    screens = [...screens, screen]
    return withMockDelay(ok(cloneBigScreen(screen)))
  }

  // 更新 / 删除
  const idMatch = SCREEN_ID.exec(pathname)
  if (idMatch) {
    const screenId = decode(idMatch[1])
    const index = screens.findIndex((item) => item.id === screenId)
    if (index === -1) return withMockDelay(fail(`大屏不存在：${screenId}`))

    if (request.method === 'PUT') {
      const body = (await request.json()) as unknown
      const screen = normalizeScreens([body])[0]
      if (!screen) return withMockDelay(fail('大屏配置格式不正确'))
      screen.id = screenId
      screens = screens.map((item) => (item.id === screenId ? screen : item))
      return withMockDelay(ok(cloneBigScreen(screen)))
    }

    if (request.method === 'DELETE') {
      screens = screens.filter((item) => item.id !== screenId)
      return withMockDelay(ok(null))
    }
  }

  return null
}
