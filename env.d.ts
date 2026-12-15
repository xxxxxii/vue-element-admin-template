/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 是否启用 mock 数据：'true' | 'false' */
  readonly VITE_USE_MOCK?: string
  /** 接口基础地址 */
  readonly VITE_API_BASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
