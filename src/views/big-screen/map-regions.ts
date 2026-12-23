export interface MapRegionOption {
  label: string
  value: string
}

/**
 * 可切换的地图区域。
 * 地图数据来源：阿里云 DataV.GeoAtlas（按需懒加载，不占用首屏体积）。
 */
export const mapRegionOptions: MapRegionOption[] = [
  { label: '全国', value: 'china' },
  { label: '北京市', value: '110000' },
  { label: '天津市', value: '120000' },
  { label: '河北省', value: '130000' },
  { label: '山西省', value: '140000' },
  { label: '内蒙古自治区', value: '150000' },
  { label: '辽宁省', value: '210000' },
  { label: '吉林省', value: '220000' },
  { label: '黑龙江省', value: '230000' },
  { label: '上海市', value: '310000' },
  { label: '江苏省', value: '320000' },
  { label: '浙江省', value: '330000' },
  { label: '安徽省', value: '340000' },
  { label: '福建省', value: '350000' },
  { label: '江西省', value: '360000' },
  { label: '山东省', value: '370000' },
  { label: '河南省', value: '410000' },
  { label: '湖北省', value: '420000' },
  { label: '湖南省', value: '430000' },
  { label: '广东省', value: '440000' },
  { label: '广西壮族自治区', value: '450000' },
  { label: '海南省', value: '460000' },
  { label: '重庆市', value: '500000' },
  { label: '四川省', value: '510000' },
  { label: '贵州省', value: '520000' },
  { label: '云南省', value: '530000' },
  { label: '西藏自治区', value: '540000' },
  { label: '陕西省', value: '610000' },
  { label: '甘肃省', value: '620000' },
  { label: '青海省', value: '630000' },
  { label: '宁夏回族自治区', value: '640000' },
  { label: '新疆维吾尔自治区', value: '650000' },
  { label: '台湾省', value: '710000' },
  { label: '香港特别行政区', value: '810000' },
  { label: '澳门特别行政区', value: '820000' },
]

const regionModules = import.meta.glob('./assets/regions/*.json') as Record<
  string,
  () => Promise<{ default: unknown }>
>

const DEFAULT_ENCODE_SCALE = 1024

interface EncodedFeature {
  type?: string
  properties?: { name?: string }
  geometry?: {
    type?: string
    coordinates?: string[] | string[][]
    encodeOffsets?: number[][] | number[][][]
  }
}

interface EncodedFeatureCollection {
  type?: string
  UTF8Encoding?: boolean
  UTF8Scale?: number
  features?: EncodedFeature[]
}

/** 阿里 DataV 区域数据使用 UTF-8 压缩坐标，需要先解码为常规经纬度 */
function decodeRing(ring: string, offsets: number[] | undefined, scale: number): number[][] {
  const result: number[][] = []
  let prevX = offsets?.[0] ?? 0
  let prevY = offsets?.[1] ?? 0
  for (let index = 0; index < ring.length; index += 2) {
    let x = ring.charCodeAt(index) - 64
    let y = ring.charCodeAt(index + 1) - 64
    x = (x >> 1) ^ (-(x & 1))
    y = (y >> 1) ^ (-(y & 1))
    x += prevX
    y += prevY
    prevX = x
    prevY = y
    result.push([x / scale, y / scale])
  }
  return result
}

function decodeRegionGeoJson(data: unknown): unknown {
  const source = data as EncodedFeatureCollection
  if (!source || source.UTF8Encoding !== true || !Array.isArray(source.features)) return data
  const scale = source.UTF8Scale ?? DEFAULT_ENCODE_SCALE
  const features = source.features.map((feature) => {
    const geometry = feature.geometry
    if (!geometry || !Array.isArray(geometry.coordinates)) return feature
    if (geometry.type === 'Polygon') {
      const offsets = geometry.encodeOffsets as number[][] | undefined
      const rings = geometry.coordinates as string[]
      return {
        ...feature,
        geometry: {
          ...geometry,
          coordinates: rings.map((ring, index) => decodeRing(ring, offsets?.[index], scale)),
        },
      }
    }
    if (geometry.type === 'MultiPolygon') {
      const offsets = geometry.encodeOffsets as number[][][] | undefined
      const polygons = geometry.coordinates as string[][]
      return {
        ...feature,
        geometry: {
          ...geometry,
          coordinates: polygons.map((rings, polygonIndex) =>
            rings.map((ring, ringIndex) =>
              decodeRing(ring, offsets?.[polygonIndex]?.[ringIndex], scale),
            ),
          ),
        },
      }
    }
    return feature
  })
  return { type: source.type ?? 'FeatureCollection', features }
}

/** 解码结果按区域缓存：避免切换大屏、打开预览时重复解码 UTF-8 压缩坐标 */
const decodedRegionCache = new Map<string, unknown>()

export async function loadRegionGeoJson(region: string): Promise<unknown> {
  const cached = decodedRegionCache.get(region)
  if (cached !== undefined) return cached
  let raw: unknown
  if (region === 'china') {
    const module = await import('./assets/china.json')
    raw = module.default
  } else {
    const loader = regionModules[`./assets/regions/${region}.json`]
    if (!loader) throw new Error(`未找到区域地图：${region}`)
    const module = await loader()
    raw = module.default
  }
  const decoded = decodeRegionGeoJson(raw)
  decodedRegionCache.set(region, decoded)
  return decoded
}
