import { inject, type InjectionKey } from 'vue'
import { defaultMapStyle, type MapStyleKey } from './map-styles'

/** 高德地图实例的最小接口，避免额外引入类型包 */
export interface AmapMap {
  destroy: () => void
  setZoomAndCenter: (zoom: number, center: [number, number]) => void
  getZoom?: () => number
  setPitch: (pitch: number) => void
  setRotation: (rotation: number) => void
  setMapStyle: (style: string) => void
  setStatus: (status: Record<string, boolean>) => void
  setFitView: (overlays?: unknown[], immediately?: boolean, avoid?: number[]) => void
  add: (overlay: unknown) => void
  remove: (overlay: unknown) => void
  clearMap: () => void
  resize?: () => void
  on?: (event: string, handler: () => void) => void
  off?: (event: string, handler: () => void) => void
}

/** 地图可视化参数：其他组件可通过 API 动态调整 */
export interface ScreenMapVisualOptions {
  /** 地图区域：china 或省份行政区划代码 */
  region?: string
  /** 底图样式 */
  mapStyle?: MapStyleKey
  /** 区域面图层 */
  showArea?: boolean
  /** 区域边界图层 */
  showBorder?: boolean
  /** 边界宽度 */
  borderWidth?: number
  /** 3D 视角 */
  view3D?: boolean
  /** 俯仰角 */
  pitch?: number
  /** 旋转角 */
  rotation?: number
  /** 区域外遮罩 */
  maskEnabled?: boolean
  maskColor?: string
  maskOpacity?: number
  /** 缩放比例：1 为自动适配区域，大于 1 拉近，小于 1 拉远 */
  zoomScale?: number
  /** 是否允许鼠标缩放、拖动和旋转 */
  roam?: boolean
}

export interface ResolvedMapVisualOptions {
  region: string
  mapStyle: MapStyleKey
  showArea: boolean
  showBorder: boolean
  borderWidth: number
  view3D: boolean
  pitch: number
  rotation: number
  maskEnabled: boolean
  maskColor: string
  maskOpacity: number
  zoomScale: number
  roam: boolean
}

export const defaultMapVisualOptions: ResolvedMapVisualOptions = {
  region: 'china',
  mapStyle: defaultMapStyle,
  showArea: true,
  showBorder: true,
  borderWidth: 1.5,
  view3D: false,
  pitch: 0,
  rotation: 0,
  maskEnabled: true,
  maskColor: '#030a14',
  maskOpacity: 0.66,
  zoomScale: 1,
  roam: true,
}

export interface ScreenMapApi {
  /** 合并更新地图配置，传参优先级高于配置面板 */
  update: (options: ScreenMapVisualOptions) => void
  /** 恢复为配置面板中的配置 */
  reset: () => void
  /** 读取当前生效的地图配置 */
  getOptions: () => ResolvedMapVisualOptions
  /** 获取高德地图实例，可执行更多原生能力 */
  getInstance: () => AmapMap | null
  /** 当前大屏中是否存在已初始化的地图 */
  isAvailable: () => boolean
  /** 绘制/覆盖地图上的数据标记点 */
  setMarkers: (markers: ScreenMapMarker[]) => void
  /** 清除地图上的数据标记点 */
  clearMarkers: () => void
}

/** 地图数据标记点：由其他组件配置后调用地图绘制 */
export interface ScreenMapMarker {
  /** 经度 */
  lng: number
  /** 纬度 */
  lat: number
  /** 名称 */
  name?: string
  /** 数值或文本 */
  value?: string | number
  /** 标记颜色 */
  color?: string
}

export interface ScreenMapRegistry {
  register: (api: ScreenMapApi) => void
  unregister: (api: ScreenMapApi) => void
  update: (options: ScreenMapVisualOptions) => void
  reset: () => void
  getOptions: () => ResolvedMapVisualOptions
  getInstance: () => AmapMap | null
  isAvailable: () => boolean
  setMarkers: (markers: ScreenMapMarker[]) => void
  clearMarkers: () => void
}

export const screenMapKey: InjectionKey<ScreenMapRegistry> = Symbol('big-screen-map')

export function createScreenMapRegistry(): ScreenMapRegistry {
  let current: ScreenMapApi | null = null
  /** 已应用过的运行时配置，地图重新挂载时自动恢复 */
  let applied: ScreenMapVisualOptions = {}
  /** 地图尚未挂载时的待应用配置 */
  let pending: ScreenMapVisualOptions = {}
  /** 最近一次设置的标记点，地图重新挂载时自动恢复 */
  let markers: ScreenMapMarker[] | null = null

  return {
    register(api) {
      current = api
      const queued = { ...applied, ...pending }
      if (Object.keys(queued).length > 0) api.update(queued)
      pending = {}
      if (markers) api.setMarkers(markers)
    },
    unregister(api) {
      if (current === api) current = null
    },
    update(options) {
      applied = { ...applied, ...options }
      if (current) current.update(options)
      else pending = { ...pending, ...options }
    },
    reset() {
      applied = {}
      pending = {}
      current?.reset()
    },
    getOptions() {
      return current?.getOptions() ?? { ...defaultMapVisualOptions, ...applied }
    },
    getInstance() {
      return current?.getInstance() ?? null
    },
    isAvailable() {
      return current !== null
    },
    setMarkers(next) {
      markers = next
      current?.setMarkers(next)
    },
    clearMarkers() {
      markers = null
      current?.clearMarkers()
    },
  }
}

/**
 * 大屏内的任意组件都可以通过该接口控制地图。
 *
 * const map = useScreenMapApi()
 * map.update({ view3D: true, pitch: 55, showBorder: false })
 * map.update({ region: '500000', mapStyle: 'dark' })
 * map.reset()
 *
 * 地图尚未初始化时调用不会报错，配置会在地图就绪后自动应用。
 */
export function useScreenMapApi(): ScreenMapApi {
  const registry = inject(screenMapKey, null)

  return {
    update(options) {
      registry?.update(options)
    },
    reset() {
      registry?.reset()
    },
    getOptions() {
      return registry?.getOptions() ?? { ...defaultMapVisualOptions }
    },
    getInstance() {
      return registry?.getInstance() ?? null
    },
    isAvailable() {
      return registry?.isAvailable() ?? false
    },
    setMarkers(markers) {
      registry?.setMarkers(markers)
    },
    clearMarkers() {
      registry?.clearMarkers()
    },
  }
}
