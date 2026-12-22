import { request } from '@/utils/request'

import { isRemoteBigScreenMode, type BigScreenDataMode } from './config'
import { cloneBigScreen, getScreenVersion, normalizeScreens } from './model'
import { loadBigScreens, saveBigScreens } from './storage'
import type { BigScreen } from './types'

/**
 * 大屏配置仓储：屏蔽「本地 JSON」与「后端接口」两种数据来源。
 * 返回值 boolean 表示是否同步成功（本地模式写入 screens.json 失败时为 false）。
 */
export interface BigScreenRepository {
  readonly mode: BigScreenDataMode
  /** 配置页：读取全部大屏 */
  loadScreens(): Promise<BigScreen[]>
  /** 展示页：读取线上可见的大屏 */
  loadDisplayScreens(): Promise<BigScreen[]>
  createScreen(screen: BigScreen): Promise<boolean>
  updateScreen(screen: BigScreen): Promise<boolean>
  deleteScreen(screenId: string): Promise<boolean>
  /** 批量覆盖（导入 JSON 等场景） */
  replaceScreens(screens: BigScreen[]): Promise<boolean>
  publishVersion(screen: BigScreen, version: string): Promise<boolean>
  enableVersion(screen: BigScreen, version: string): Promise<boolean>
}

const createLocalRepository = (): BigScreenRepository => {
  let cache: BigScreen[] | null = null

  const ensureScreens = async (): Promise<BigScreen[]> => {
    cache ??= await loadBigScreens()
    return cache
  }

  const persist = (screens: BigScreen[]): Promise<boolean> => saveBigScreens(screens)

  const upsert = async (screen: BigScreen): Promise<boolean> => {
    const screens = await ensureScreens()
    const snapshot = cloneBigScreen(screen)
    const index = screens.findIndex((item) => item.id === snapshot.id)
    if (index === -1) screens.push(snapshot)
    else screens[index] = snapshot

    if (snapshot.isMainScreen) {
      screens.forEach((item) => {
        if (item.id !== snapshot.id) item.isMainScreen = false
      })
    }
    return persist(screens)
  }

  return {
    mode: 'local',
    loadScreens: async () => (await ensureScreens()).map(cloneBigScreen),
    // 展示页每次重新读取，确保拿到最新的 screens.json / 本地缓存
    loadDisplayScreens: async () => (await loadBigScreens()).map(cloneBigScreen),
    createScreen: upsert,
    updateScreen: upsert,
    async deleteScreen(screenId) {
      const screens = (await ensureScreens()).filter((item) => item.id !== screenId)
      cache = screens
      return persist(screens)
    },
    async replaceScreens(screens) {
      cache = screens.map(cloneBigScreen)
      return persist(cache)
    },
    publishVersion: upsert,
    enableVersion: upsert,
  }
}

const versionPath = (screenId: string, version: string): string =>
  `/big-screens/${encodeURIComponent(screenId)}/versions/${encodeURIComponent(version)}`

const remoteRequest = async (config: Parameters<typeof request>[0]): Promise<boolean> => {
  await request(config)
  return true
}

const saveScreen = (screen: BigScreen): Promise<boolean> =>
  remoteRequest({
    url: `/big-screens/${encodeURIComponent(screen.id)}`,
    method: 'put',
    data: screen,
  })

const createRemoteRepository = (): BigScreenRepository => ({
  mode: 'remote',
  async loadScreens() {
    const data = await request<unknown>({ url: '/big-screens', method: 'get' })
    return normalizeScreens(data)
  },
  async loadDisplayScreens() {
    const data = await request<unknown>({ url: '/big-screens/display', method: 'get' }, { force: true })
    return normalizeScreens(data)
  },
  createScreen: (screen) => remoteRequest({ url: '/big-screens', method: 'post', data: screen }),
  updateScreen: saveScreen,
  deleteScreen: (screenId) =>
    remoteRequest({ url: `/big-screens/${encodeURIComponent(screenId)}`, method: 'delete' }),
  replaceScreens: (screens) => remoteRequest({ url: '/big-screens', method: 'put', data: screens }),
  async publishVersion(screen, version) {
    // 先保存版本配置，再发布，避免发布后线上取到旧内容
    if (!getScreenVersion(screen, version)) {
      throw new Error(`大屏「${screen.name}」不存在版本 ${version}`)
    }
    await saveScreen(screen)
    return remoteRequest({
      url: `${versionPath(screen.id, version)}/publish`,
      method: 'put',
      data: { version },
    })
  },
  async enableVersion(screen, version) {
    await saveScreen(screen)
    return remoteRequest({
      url: `${versionPath(screen.id, version)}/enable`,
      method: 'put',
      data: { version },
    })
  },
})

export const bigScreenRepository: BigScreenRepository = isRemoteBigScreenMode
  ? createRemoteRepository()
  : createLocalRepository()
