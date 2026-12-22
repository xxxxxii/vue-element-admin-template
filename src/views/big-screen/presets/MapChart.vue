<script setup lang="ts">
import { computed, inject, onMounted, onUnmounted, ref, watch } from 'vue'
import { load as loadAmap } from '@amap/amap-jsapi-loader'
import {
  defaultMapVisualOptions,
  screenMapKey,
  type AmapMap,
  type ResolvedMapVisualOptions,
  type ScreenMapApi,
  type ScreenMapMarker,
  type ScreenMapVisualOptions,
} from '../map-api'
import { difference, type Pair, type Polygon } from 'polygon-clipping'
import { getMapStyle, getMapStyleKey, type MapStyleKey } from '../map-styles'
import { loadRegionGeoJson } from '../map-regions'
import type { ScreenComponentOptions } from '../types'

interface AmapOverlay {
  [key: string]: unknown
}

interface AmapNamespace {
  Map: new (container: HTMLElement, options: Record<string, unknown>) => AmapMap
  Polygon: new (options: Record<string, unknown>) => AmapOverlay
  Marker: new (options: Record<string, unknown>) => AmapOverlay
}

interface RegionGeometry {
  type?: string
  coordinates?: number[][][] | number[][][][]
}

interface RegionFeature {
  geometry?: RegionGeometry
}

interface RegionCollection {
  features?: RegionFeature[]
}

const props = defineProps<{
  options?: ScreenComponentOptions | null
}>()

const runtimeOptions = ref<ScreenMapVisualOptions>({})
const registry = inject(screenMapKey, null)
const containerRef = ref<HTMLDivElement | null>(null)
const loading = ref(true)
const loadError = ref('')

const readBoolean = (runtime: unknown, prop: unknown, fallback: boolean): boolean => {
  if (typeof runtime === 'boolean') return runtime
  if (typeof prop === 'boolean') return prop
  return fallback
}

const readString = (runtime: unknown, prop: unknown, fallback: string): string => {
  if (typeof runtime === 'string' && runtime) return runtime
  if (typeof prop === 'string' && prop) return prop
  return fallback
}

const readNumber = (runtime: unknown, prop: unknown, fallback: number): number => {
  const value = Number(runtime ?? prop)
  return Number.isFinite(value) ? value : fallback
}

const visual = computed<ResolvedMapVisualOptions>(() => ({
  region: readString(
    runtimeOptions.value.region,
    props.options?.region,
    defaultMapVisualOptions.region,
  ),
  mapStyle: getMapStyleKey(
    readString(
      runtimeOptions.value.mapStyle,
      props.options?.mapStyle,
      defaultMapVisualOptions.mapStyle,
    ),
  ),
  showArea: readBoolean(
    runtimeOptions.value.showArea,
    props.options?.showArea,
    defaultMapVisualOptions.showArea,
  ),
  showBorder: readBoolean(
    runtimeOptions.value.showBorder,
    props.options?.showBorder,
    defaultMapVisualOptions.showBorder,
  ),
  borderWidth: Math.min(
    6,
    Math.max(
      0.5,
      readNumber(
        runtimeOptions.value.borderWidth,
        props.options?.borderWidth,
        defaultMapVisualOptions.borderWidth,
      ),
    ),
  ),
  view3D: readBoolean(
    runtimeOptions.value.view3D,
    props.options?.view3D,
    defaultMapVisualOptions.view3D,
  ),
  pitch: Math.min(
    70,
    Math.max(
      0,
      readNumber(runtimeOptions.value.pitch, props.options?.pitch, defaultMapVisualOptions.pitch),
    ),
  ),
  rotation: Math.min(
    360,
    Math.max(
      0,
      readNumber(
        runtimeOptions.value.rotation,
        props.options?.rotation,
        defaultMapVisualOptions.rotation,
      ),
    ),
  ),
  maskEnabled: readBoolean(
    runtimeOptions.value.maskEnabled,
    props.options?.maskEnabled,
    defaultMapVisualOptions.maskEnabled,
  ),
  maskColor: readString(
    runtimeOptions.value.maskColor,
    props.options?.maskColor,
    defaultMapVisualOptions.maskColor,
  ),
  maskOpacity: Math.min(
    1,
    Math.max(
      0,
      readNumber(
        runtimeOptions.value.maskOpacity,
        props.options?.maskOpacity,
        defaultMapVisualOptions.maskOpacity,
      ),
    ),
  ),
  zoomScale: Math.min(
    3,
    Math.max(
      0.5,
      readNumber(
        runtimeOptions.value.zoomScale,
        props.options?.zoomScale,
        defaultMapVisualOptions.zoomScale,
      ),
    ),
  ),
  roam: readBoolean(runtimeOptions.value.roam, props.options?.roam, defaultMapVisualOptions.roam),
}))

let amap: AmapNamespace | null = null
let map: AmapMap | null = null
let overlays: AmapOverlay[] = []
let fitOverlays: AmapOverlay[] = []
let markerOverlays: AmapOverlay[] = []
let resizeObserver: ResizeObserver | null = null
let initToken = 0
let regionToken = 0
let destroyed = false
let started = false
let lastRegion = ''
let lastStyle: MapStyleKey | null = null
let lastPitch = 0
let lastRotation = 0

const WORLD_RING: Pair[] = [
  [-180, -85],
  [180, -85],
  [180, 85],
  [-180, 85],
  [-180, -85],
]

/** 区域外遮罩：世界范围减去所选区域，得到若干简单多边形后逐块绘制 */
let maskPolygons: Polygon[] | null = null

/** 提取区域多边形，每个元素是一组环（第一个为外环） */
function getPolygonRings(geoJson: unknown): number[][][][] {
  const collection = geoJson as RegionCollection
  const polygons: number[][][][] = []
  collection.features?.forEach((feature) => {
    const geometry = feature.geometry
    if (!geometry || !Array.isArray(geometry.coordinates)) return
    if (geometry.type === 'Polygon') {
      polygons.push(geometry.coordinates as number[][][])
      return
    }
    if (geometry.type === 'MultiPolygon') {
      ;(geometry.coordinates as number[][][][]).forEach((rings) => polygons.push(rings))
    }
  })
  return polygons
}

function clearOverlays(): void {
  if (!map) return
  overlays.forEach((overlay) => map?.remove(overlay))
  overlays = []
  fitOverlays = []
}

function clearMarkerOverlays(): void {
  markerOverlays.forEach((overlay) => map?.remove(overlay))
  markerOverlays = []
}

const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[char] ?? char
  })

/** 生成标记点的 HTML 内容：名称 + 数值气泡，底部圆点落在坐标上 */
function buildMarkerContent(marker: ScreenMapMarker): string {
  const color = marker.color || '#4fd1ff'
  const name = escapeHtml(marker.name ?? '')
  const value = marker.value === undefined || marker.value === null ? '' : escapeHtml(String(marker.value))
  const valueHtml = value
    ? `<span style="color:${color};font-size:12px;font-weight:700;font-family:'DIN Alternate','Helvetica Neue',monospace;">${value}</span>`
    : ''
  return `<div style="display:flex;flex-direction:column;align-items:center;gap:3px;">
    <div style="display:flex;align-items:center;gap:6px;padding:2px 8px;white-space:nowrap;background:rgba(6,18,34,0.85);border:1px solid ${color}66;border-radius:10px;box-shadow:0 0 10px ${color}55;">
      <span style="color:#eaf4ff;font-size:12px;">${name}</span>${valueHtml}
    </div>
    <span style="width:8px;height:8px;border-radius:50%;background:${color};box-shadow:0 0 8px ${color};"></span>
  </div>`
}

/** 绘制数据标记点，覆盖上一次的标记 */
function renderMarkers(markers: ScreenMapMarker[]): void {
  if (!map || !amap) return
  clearMarkerOverlays()
  const instance = map
  const ns = amap
  markers.forEach((marker) => {
    if (!Number.isFinite(marker.lng) || !Number.isFinite(marker.lat)) return
    const overlay = new ns.Marker({
      position: [marker.lng, marker.lat],
      anchor: 'bottom-center',
      zIndex: 120,
      bubble: true,
      content: buildMarkerContent(marker),
    })
    instance.add(overlay)
    markerOverlays.push(overlay)
  })
}

/** 计算区域整体中心点，用于按缩放比例重新定位 */
function getRegionCenter(geoJson: unknown): [number, number] {
  let minLng = 180
  let maxLng = -180
  let minLat = 90
  let maxLat = -90
  getPolygonRings(geoJson).forEach((rings) => {
    rings[0]?.forEach(([lng = 0, lat = 0]) => {
      minLng = Math.min(minLng, lng)
      maxLng = Math.max(maxLng, lng)
      minLat = Math.min(minLat, lat)
      maxLat = Math.max(maxLat, lat)
    })
  })
  if (minLng > maxLng) return [104.2, 35.8]
  return [(minLng + maxLng) / 2, (minLat + maxLat) / 2]
}

/** 世界范围减去区域，得到区域外的简单多边形（避免高德多环渲染伪影） */
function buildMaskPolygons(geoJson: unknown): Polygon[] {
  const regions: Polygon[] = getPolygonRings(geoJson)
    .map((rings) => rings[0])
    .filter((ring): ring is number[][] => Array.isArray(ring) && ring.length > 2)
    .map((ring) => [ring as Pair[]])
  if (regions.length === 0) return [[WORLD_RING]]
  try {
    return difference([WORLD_RING], ...regions)
  } catch (error) {
    console.warn('[big-screen] 区域遮罩计算失败', error)
    return []
  }
}

function renderRegion(): void {
  if (!map || !amap || !currentGeoJson) return
  const instance = map
  const ns = amap
  const config = visual.value
  const style = getMapStyle(config.mapStyle)
  clearOverlays()

  if (config.maskEnabled && config.maskOpacity > 0) {
    if (!maskPolygons) maskPolygons = buildMaskPolygons(currentGeoJson)
    maskPolygons.forEach((polygon) => {
      const ring = polygon[0]
      if (!ring || ring.length < 3) return
      const mask = new ns.Polygon({
        path: ring,
        fillColor: config.maskColor,
        fillOpacity: config.maskOpacity,
        strokeWeight: 0,
        bubble: true,
        zIndex: 60,
      })
      instance.add(mask)
      overlays.push(mask)
    })
  }

  getPolygonRings(currentGeoJson).forEach((rings) => {
    // 高德对多环（带洞）多边形支持不稳定，这里只取外环，避免出现三角伪影
    const outerRing = rings[0]
    if (!outerRing || outerRing.length < 3) return
    if (config.showArea) {
      const fill = new ns.Polygon({
        path: outerRing,
        fillColor: style.fillColor,
        fillOpacity: style.fillOpacity,
        strokeWeight: 0,
        bubble: true,
        zIndex: 70,
      })
      instance.add(fill)
      overlays.push(fill)
      fitOverlays.push(fill)
    }
    if (config.showBorder) {
      const border = new ns.Polygon({
        path: outerRing,
        fillOpacity: 0,
        strokeColor: style.strokeColor,
        strokeOpacity: style.strokeOpacity,
        strokeWeight: config.borderWidth,
        bubble: true,
        zIndex: 80,
      })
      instance.add(border)
      overlays.push(border)
      fitOverlays.push(border)
    }
  })

  if (fitOverlays.length > 0) {
    instance.setFitView(fitOverlays, true, [40, 40, 40, 40])
    if (Math.abs(config.zoomScale - 1) > 0.01) {
      const baseZoom = instance.getZoom?.() ?? 4
      const targetZoom = Math.min(18, Math.max(2, baseZoom + Math.log2(config.zoomScale)))
      instance.setZoomAndCenter(targetZoom, getRegionCenter(currentGeoJson))
    }
  }
}

let currentGeoJson: unknown = null

async function applyRegion(region: string): Promise<void> {
  if (!map) return
  const token = ++regionToken
  try {
    const geoJson = await loadRegionGeoJson(region)
    if (token !== regionToken || !map) return
    currentGeoJson = geoJson
    maskPolygons = null
    renderRegion()
  } catch (error) {
    console.warn(`[big-screen] 区域地图加载失败：${region}`, error)
  }
}

function applyStyle(styleKey: MapStyleKey): void {
  if (!map) return
  map.setMapStyle(getMapStyle(styleKey).amapStyle)
}

function applyInteractions(config: ResolvedMapVisualOptions): void {
  if (!map) return
  map.setStatus({
    dragEnable: config.roam,
    zoomEnable: config.roam,
    rotateEnable: config.roam,
    pitchEnable: config.roam,
    doubleClickZoom: config.roam,
    scrollWheel: config.roam,
    keyboardEnable: config.roam,
  })
}

function applyView(config: ResolvedMapVisualOptions): void {
  if (!map) return
  map.setPitch(config.view3D ? config.pitch : 0)
  map.setRotation(config.view3D ? config.rotation : 0)
}

function destroyMap(): void {
  resizeObserver?.disconnect()
  resizeObserver = null
  clearMarkerOverlays()
  clearOverlays()
  map?.destroy()
  map = null
  amap = null
  currentGeoJson = null
  maskPolygons = null
  started = false
  loading.value = true
}

async function initMap(): Promise<void> {
  if (!containerRef.value || destroyed) return
  const token = ++initToken
  destroyMap()

  const key = (import.meta.env.VITE_AMAP_KEY ?? '').trim()
  const securityCode = (import.meta.env.VITE_AMAP_SECURITY_CODE ?? '').trim()
  if (!key) {
    loading.value = false
    loadError.value = '未配置高德 Key，请在 .env.development 中设置 VITE_AMAP_KEY'
    return
  }
  if (securityCode) {
    window._AMapSecurityConfig = { securityJsCode: securityCode }
  }

  const config = visual.value
  try {
    amap = (await loadAmap({ key, version: '2.0' })) as AmapNamespace
    if (token !== initToken || destroyed || !containerRef.value) return

    map = new amap.Map(containerRef.value, {
      viewMode: '3D',
      zoom: 4,
      center: [104.2, 35.8],
      pitch: config.view3D ? config.pitch : 0,
      rotation: config.view3D ? config.rotation : 0,
      mapStyle: getMapStyle(config.mapStyle).amapStyle,
      resizeEnable: true,
      doubleClickZoom: true,
      zooms: [2, 18],
    })
    lastStyle = config.mapStyle
    lastRegion = config.region
    lastPitch = config.view3D ? config.pitch : 0
    lastRotation = config.view3D ? config.rotation : 0

    const instance = map
    const start = () => {
      if (started || token !== initToken) return
      started = true
      applyStyle(lastStyle ?? config.mapStyle)
      applyInteractions(config)
      applyView(config)
      void applyRegion(config.region)
      instance.resize?.()
      loading.value = false
      loadError.value = ''
      registry?.register(mapApi)
    }
    if (instance.on) instance.on('complete', start)
    else start()

    resizeObserver = new ResizeObserver(() => instance.resize?.())
    resizeObserver.observe(containerRef.value)
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : String(error)
    loading.value = false
  }
}

function applyOptions(): void {
  if (!map) {
    void initMap()
    return
  }
  const config = visual.value
  if (config.mapStyle !== lastStyle) {
    lastStyle = config.mapStyle
    applyStyle(config.mapStyle)
  }
  applyInteractions(config)
  applyView(config)
  renderRegion()

  if (config.region !== lastRegion) {
    lastRegion = config.region
    void applyRegion(config.region)
  }

  if (config.pitch !== lastPitch || config.rotation !== lastRotation) {
    lastPitch = config.view3D ? config.pitch : 0
    lastRotation = config.view3D ? config.rotation : 0
  }
}

const mapApi: ScreenMapApi = {
  update(options) {
    runtimeOptions.value = { ...runtimeOptions.value, ...options }
    applyOptions()
  },
  reset() {
    runtimeOptions.value = {}
    applyOptions()
  },
  getOptions: () => visual.value,
  getInstance: () => map,
  isAvailable: () => map !== null,
  setMarkers: (markers) => renderMarkers(markers),
  clearMarkers: () => clearMarkerOverlays(),
}

onMounted(() => {
  void initMap()
})

onUnmounted(() => {
  destroyed = true
  registry?.unregister(mapApi)
  destroyMap()
})

watch(
  () => props.options,
  () => {
    applyOptions()
  },
  { deep: true },
)
</script>

<template>
  <div class="preset-amap">
    <div ref="containerRef" class="map-canvas"></div>
    <div v-if="loading && !loadError" class="map-mask">地图加载中…</div>
    <div v-else-if="loadError" class="map-mask is-error">{{ loadError }}</div>
  </div>
</template>

<style scoped>
.preset-amap {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  border-radius: 8px;
}

.preset-amap::after {
  position: absolute;
  inset: 0;
  pointer-events: none;
  content: '';
  box-shadow: inset 0 0 60px rgb(3 10 20 / 85%);
}

.map-canvas {
  position: absolute;
  inset: 0;
}

.map-mask {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  color: #8fa6c4;
  font-size: 12px;
  text-align: center;
  pointer-events: none;
  background: rgb(8 18 32 / 45%);
}

.map-mask.is-error {
  color: #ffb4b4;
}

.preset-amap :deep(.amap-logo),
.preset-amap :deep(.amap-copyright) {
  font-size: 10px;
  opacity: 0.7;
}
</style>
