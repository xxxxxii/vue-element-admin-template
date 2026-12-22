export type ScreenTemplate =
  | 'two-column'
  | 'three-column'
  | 'left-main'
  | 'dashboard'
  | 'four-grid'
  | 'map'

export type ScreenDataSourceType = 'mock' | 'json' | 'api'

export interface ScreenDataSource {
  type: ScreenDataSourceType
  json: string
  api: string
  method: 'GET' | 'POST'
  body: string
  refreshInterval: number
  headers?: Record<string, string>
}

export interface ScreenNavigate {
  screenId: string
  passClickData: boolean
  paramsJson: string
}

export type ScreenComponentOptionValue = string | number | boolean
export type ScreenComponentOptions = Record<string, ScreenComponentOptionValue>

export interface ScreenComponent {
  id: string
  type?: string
  name?: string
  label: string
  icon?: string
  isPreset: boolean
  width?: number | null
  /** 组件级自定义配置项，键值由组件配置 schema 决定 */
  options?: ScreenComponentOptions
  dataSource: ScreenDataSource
  navigateTo: ScreenNavigate
}

export interface ScreenZone {
  components: ScreenComponent[]
  props: {
    title: string
    background: string
    navigateTo: ScreenNavigate
    /** 不使用区域样式（边框、背景、装饰角标、内边距），由组件自身样式决定外观 */
    plain?: boolean
    /** 区域列宽（px），全屏地图布局的左右列生效；未设置时跟随组件宽度 */
    width?: number | null
  }
}

export interface ScreenHeaderZone {
  component: ScreenComponent | null
  config: {
    noPadding: boolean
    heightMode: 'auto' | 'fixed'
    height: number
  }
}

/** 地图层：可放在布局中间，也可作为全屏背景 */
export interface ScreenMapZone {
  component: ScreenComponent | null
  config: {
    fullscreen: boolean
    opacity: number
    /** 全屏地图时其他区域/组件的透明度 */
    contentOpacity: number
  }
}

/** 单个版本的布局配置 */
export interface ScreenConfig {
  template: ScreenTemplate
  screenWidth: number
  screenHeight: number
  zones: ScreenZone[]
  headerZone: ScreenHeaderZone
  mapZone: ScreenMapZone
}

/** 大屏版本：配置 + 发布/启用状态 */
export interface ScreenVersion {
  version: string
  config: ScreenConfig
  published: boolean
  enabled: boolean
  publishedAt?: string
}

export interface BigScreen {
  id: string
  name: string
  isMainScreen: boolean
  versions: ScreenVersion[]
  /** 以下扁平字段为「当前编辑版本」的投影，保存时会同步回 versions */
  template: ScreenTemplate
  screenWidth: number
  screenHeight: number
  zones: ScreenZone[]
  version: string
  enabled: boolean
  published: boolean
  publishedAt?: string
  headerZone: ScreenHeaderZone
  mapZone: ScreenMapZone
}

export interface ScreenNavigatePayload {
  navigateTo: ScreenNavigate
  clickData?: unknown
}

export type NavigateToScreen = (screenIdOrName: string, params?: Record<string, string>) => void
