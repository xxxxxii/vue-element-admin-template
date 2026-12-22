/** 高德内置底图样式：amap://styles/{id} */
export type MapStyleKey =
  | 'normal'
  | 'dark'
  | 'blue'
  | 'darkblue'
  | 'grey'
  | 'light'
  | 'fresh'
  | 'graffiti'
  | 'whitesmoke'
  | 'macaron'
  | 'wine'

export interface MapStyleOption {
  label: string
  value: MapStyleKey
}

export const mapStyleOptions: MapStyleOption[] = [
  { label: '标准', value: 'normal' },
  { label: '幻影黑', value: 'dark' },
  { label: '靛青蓝', value: 'blue' },
  { label: '极夜蓝', value: 'darkblue' },
  { label: '雅士灰', value: 'grey' },
  { label: '月光银', value: 'light' },
  { label: '草色青', value: 'fresh' },
  { label: '涂鸦', value: 'graffiti' },
  { label: '远山黛', value: 'whitesmoke' },
  { label: '马卡龙', value: 'macaron' },
  { label: '酱籽', value: 'wine' },
]

export const defaultMapStyle: MapStyleKey = 'dark'

export interface MapStyleConfig {
  /** 高德内置地图样式 */
  amapStyle: string
  /** 区域面填充 */
  fillColor: string
  fillOpacity: number
  /** 区域边界 */
  strokeColor: string
  strokeOpacity: number
}

/** 深色底图上的区域配色 */
const darkRegion = {
  fillColor: '#409eff',
  fillOpacity: 0.16,
  strokeColor: '#aae0ff',
  strokeOpacity: 0.95,
}

/** 浅色底图上的区域配色 */
const lightRegion = {
  fillColor: '#1f6fd0',
  fillOpacity: 0.14,
  strokeColor: '#185abe',
  strokeOpacity: 0.9,
}

const styleKeys: MapStyleKey[] = [
  'normal',
  'dark',
  'blue',
  'darkblue',
  'grey',
  'light',
  'fresh',
  'graffiti',
  'whitesmoke',
  'macaron',
  'wine',
]

const darkKeys: MapStyleKey[] = ['dark', 'blue', 'darkblue', 'graffiti', 'wine']

const mapStyles = styleKeys.reduce<Record<MapStyleKey, MapStyleConfig>>(
  (result, key) => {
    result[key] = {
      amapStyle: `amap://styles/${key}`,
      ...(darkKeys.includes(key) ? darkRegion : lightRegion),
    }
    return result
  },
  {} as Record<MapStyleKey, MapStyleConfig>,
)

export function getMapStyleKey(value: unknown): MapStyleKey {
  return typeof value === 'string' && styleKeys.includes(value as MapStyleKey)
    ? (value as MapStyleKey)
    : defaultMapStyle
}

export function getMapStyle(value: unknown): MapStyleConfig {
  return mapStyles[getMapStyleKey(value)]
}
