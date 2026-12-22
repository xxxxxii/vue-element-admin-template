export type BigScreenDataMode = 'local' | 'remote'

/**
 * 大屏数据模式：
 * - local：配置保存在前端 JSON（public/screens.json），打包后随静态资源上线
 * - remote：配置保存在后端，通过接口读写
 */
export const bigScreenDataMode: BigScreenDataMode =
  import.meta.env.VITE_BIG_SCREEN_MODE === 'remote' ? 'remote' : 'local'

export const isRemoteBigScreenMode = bigScreenDataMode === 'remote'

export const bigScreenModeLabel = isRemoteBigScreenMode ? '后端接口模式' : '本地 JSON 模式'
