/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 是否启用 mock 数据：'true' | 'false' */
  readonly VITE_USE_MOCK?: string
  /** 接口基础地址 */
  readonly VITE_API_BASE_URL?: string
  /** 大屏数据模式：'local'（前端 JSON）| 'remote'（后端接口） */
  readonly VITE_BIG_SCREEN_MODE?: string
  /** 高德 JS API Key（必填，用于大屏地图） */
  readonly VITE_AMAP_KEY?: string
  /** 高德 JS API 安全密钥（可选，2021 年后申请的 Key 需要） */
  readonly VITE_AMAP_SECURITY_CODE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

interface Window {
  _AMapSecurityConfig?: {
    securityJsCode?: string
  }
}
