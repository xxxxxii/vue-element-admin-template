import type {
  BigScreen,
  ScreenComponent,
  ScreenConfig,
  ScreenDataSource,
  ScreenDataSourceType,
  ScreenHeaderZone,
  ScreenMapZone,
  ScreenNavigate,
  ScreenTemplate,
  ScreenVersion,
  ScreenZone,
} from './types'

export const layoutTemplates: Array<{
  id: ScreenTemplate
  name: string
  zoneCount: number
}> = [
  { id: 'two-column', name: '双列布局', zoneCount: 2 },
  { id: 'three-column', name: '三列布局', zoneCount: 3 },
  { id: 'left-main', name: '左主右副', zoneCount: 3 },
  { id: 'dashboard', name: '仪表盘', zoneCount: 4 },
  { id: 'four-grid', name: '四宫格', zoneCount: 4 },
  { id: 'map', name: '全屏地图', zoneCount: 3 },
]

export const createId = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

export const createNavigateTo = (): ScreenNavigate => ({
  screenId: '',
  passClickData: true,
  paramsJson: '{}',
})

export const createDataSource = (): ScreenDataSource => ({
  type: 'mock',
  json: '',
  api: '',
  method: 'GET',
  body: '',
  refreshInterval: 0,
})

export const createDefaultZones = (count = 2): ScreenZone[] =>
  Array.from({ length: count }, () => ({
    components: [],
    props: {
      title: '',
      background: '#1a1a2e',
      plain: false,
      navigateTo: createNavigateTo(),
    },
  }))

export const createHeaderZone = (): ScreenHeaderZone => ({
  component: null,
  config: { noPadding: false, heightMode: 'auto', height: 120 },
})

export const createMapZone = (): ScreenMapZone => ({
  component: null,
  config: { fullscreen: false, opacity: 0.9, contentOpacity: 1 },
})

export const getTemplateZoneCount = (template: ScreenTemplate) =>
  layoutTemplates.find((item) => item.id === template)?.zoneCount ?? 2

/** 组件未配置宽度时，区域列使用的默认最小宽度（px） */
export const DEFAULT_ZONE_WIDTH = 320

/** 区域列宽：优先取区域配置的宽度，其次取区域内组件宽度，都未配置时使用默认宽度 */
export const getZoneColumnWidth = (zone: ScreenZone): number => {
  const zoneWidth = zone.props.width
  if (typeof zoneWidth === 'number' && zoneWidth > 0) return zoneWidth
  const widths = zone.components
    .map((component) => component.width)
    .filter((width): width is number => typeof width === 'number' && width > 0)
  return widths.length > 0 ? Math.max(...widths) : DEFAULT_ZONE_WIDTH
}

/** 把区域列宽换算成整屏宽度百分比，保证配置画布与线上展示比例一致 */
export const getZoneColumnPercent = (zone: ScreenZone, screenWidth: number): string => {
  const percent = screenWidth > 0 ? (getZoneColumnWidth(zone) / screenWidth) * 100 : 0
  return `${percent.toFixed(4)}%`
}

export const createBigScreen = (
  name = '未命名大屏',
  template: ScreenTemplate = 'two-column',
): BigScreen => {
  const mapZone = createMapZone()
  // 全屏地图布局默认让地图铺满画布，作为三列区域的背景
  if (template === 'map') mapZone.config.fullscreen = true
  const config: ScreenConfig = {
    template,
    screenWidth: 1920,
    screenHeight: 1080,
    zones: createDefaultZones(getTemplateZoneCount(template)),
    headerZone: createHeaderZone(),
    mapZone,
  }
  return {
    id: createId('screen'),
    name,
    isMainScreen: false,
    versions: [
      {
        version: 'v1.0',
        config,
        published: false,
        enabled: false,
      },
    ],
    template: config.template,
    screenWidth: config.screenWidth,
    screenHeight: config.screenHeight,
    zones: config.zones,
    version: 'v1.0',
    enabled: false,
    published: false,
    headerZone: config.headerZone,
    mapZone: config.mapZone,
  }
}

// 配置数据仅包含可序列化字段，JSON 克隆可同时解除 Vue 的深层响应式代理。
export const cloneBigScreen = (screen: BigScreen): BigScreen =>
  JSON.parse(JSON.stringify(screen)) as BigScreen

export const cloneScreenConfig = (config: ScreenConfig): ScreenConfig =>
  JSON.parse(JSON.stringify(config)) as ScreenConfig

/** 取当前编辑状态的布局配置（扁平字段） */
export const toScreenConfig = (screen: BigScreen): ScreenConfig => ({
  template: screen.template,
  screenWidth: screen.screenWidth,
  screenHeight: screen.screenHeight,
  zones: screen.zones,
  headerZone: screen.headerZone,
  mapZone: screen.mapZone,
})

export const applyScreenConfig = (screen: BigScreen, config: ScreenConfig): void => {
  screen.template = config.template
  screen.screenWidth = config.screenWidth
  screen.screenHeight = config.screenHeight
  screen.zones = config.zones
  screen.headerZone = config.headerZone
  screen.mapZone = config.mapZone
}

export const getScreenVersion = (screen: BigScreen, version: string): ScreenVersion | null =>
  screen.versions.find((item) => item.version === version) ?? null

/** 把当前编辑中的扁平配置同步回其所属版本 */
export const syncCurrentVersion = (screen: BigScreen): void => {
  const target = getScreenVersion(screen, screen.version)
  const config = cloneScreenConfig(toScreenConfig(screen))
  if (!target) {
    screen.versions = [
      ...screen.versions,
      {
        version: screen.version,
        config,
        published: screen.published,
        enabled: screen.enabled,
        ...(screen.publishedAt ? { publishedAt: screen.publishedAt } : {}),
      },
    ]
    return
  }
  target.config = config
  target.published = screen.published
  target.enabled = screen.enabled
  if (screen.publishedAt) target.publishedAt = screen.publishedAt
  else delete target.publishedAt
}

/** 切换当前编辑版本 */
export const switchScreenVersion = (screen: BigScreen, version: string): void => {
  const target = getScreenVersion(screen, version)
  if (!target) return
  if (screen.version !== version) syncCurrentVersion(screen)

  const config = cloneScreenConfig(target.config)
  applyScreenConfig(screen, config)
  screen.version = target.version
  screen.published = target.published
  screen.enabled = target.enabled
  if (target.publishedAt) screen.publishedAt = target.publishedAt
  else delete screen.publishedAt
}

/** 同一大屏同时只允许一个启用版本 */
const setOnlyVersionEnabled = (screen: BigScreen, version: string): void => {
  screen.versions.forEach((item) => {
    item.enabled = item.version === version
  })
}

/** 发布指定版本，并同步当前编辑版本的投影字段 */
export const markVersionPublished = (screen: BigScreen, version: string): void => {
  if (screen.version === version) syncCurrentVersion(screen)
  const target = getScreenVersion(screen, version)
  if (!target) return

  target.published = true
  target.publishedAt = new Date().toISOString()
  setOnlyVersionEnabled(screen, version)

  if (screen.version === version) {
    screen.published = true
    screen.publishedAt = target.publishedAt
    screen.enabled = true
  }
}

/** 启用指定版本；未发布版本不允许启用 */
export const markVersionEnabled = (screen: BigScreen, version: string): boolean => {
  if (screen.version === version) syncCurrentVersion(screen)
  const target = getScreenVersion(screen, version)
  if (!target || !target.published) return false

  setOnlyVersionEnabled(screen, version)
  if (screen.version === version) screen.enabled = true
  return true
}

export const nextVersionName = (versions: ScreenVersion[]): string => {
  let major = 0
  let minor = 0
  let matched = false
  versions.forEach((item) => {
    const result = /^v?(\d+)(?:\.(\d+))?$/i.exec(item.version.trim())
    if (!result) return
    const currentMajor = Number(result[1])
    const currentMinor = Number(result[2] ?? 0)
    if (!matched || currentMajor > major || (currentMajor === major && currentMinor >= minor)) {
      major = currentMajor
      minor = currentMinor
      matched = true
    }
  })
  return matched ? `v${major}.${minor + 1}` : 'v1.0'
}

/** 基于当前编辑内容创建新版本（不发布、不启用） */
export const createVersionFromCurrent = (screen: BigScreen, version: string): ScreenVersion => {
  syncCurrentVersion(screen)
  const next: ScreenVersion = {
    version,
    config: cloneScreenConfig(toScreenConfig(screen)),
    published: false,
    enabled: false,
  }
  screen.versions = [...screen.versions, next]
  return next
}

/** 删除版本；删除当前编辑版本时自动切换到启用版本或首个版本 */
export const removeScreenVersion = (screen: BigScreen, version: string): boolean => {
  if (screen.versions.length <= 1 || !getScreenVersion(screen, version)) return false
  screen.versions = screen.versions.filter((item) => item.version !== version)
  if (screen.version !== version) return true

  const fallback = screen.versions.find((item) => item.enabled) ?? screen.versions[0]!
  applyScreenConfig(screen, cloneScreenConfig(fallback.config))
  screen.version = fallback.version
  screen.published = fallback.published
  screen.enabled = fallback.enabled
  if (fallback.publishedAt) screen.publishedAt = fallback.publishedAt
  else delete screen.publishedAt
  return true
}

/**
 * 展示用投影：取已发布且启用的版本配置；无可用版本时返回 null。
 * 返回值是深拷贝，避免展示页修改到源数据。
 */
export const applyEnabledVersion = (screen: BigScreen): BigScreen | null => {
  const target = screen.versions.find((item) => item.published && item.enabled)
  if (!target) return null

  const result = cloneBigScreen(screen)
  applyScreenConfig(result, cloneScreenConfig(target.config))
  result.version = target.version
  result.published = true
  result.enabled = true
  if (target.publishedAt) result.publishedAt = target.publishedAt
  else delete result.publishedAt
  return result
}

const toRecord = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null

const toString = (value: unknown, fallback = '') => (typeof value === 'string' ? value : fallback)
const toNumber = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback

const normalizeNavigateTo = (value: unknown): ScreenNavigate => {
  const raw = toRecord(value)
  return {
    screenId: toString(raw?.screenId),
    passClickData: raw?.passClickData !== false,
    paramsJson: toString(raw?.paramsJson, '{}'),
  }
}

const normalizeDataSource = (value: unknown): ScreenDataSource => {
  const raw = toRecord(value)
  const sourceTypes: ScreenDataSourceType[] = ['mock', 'json', 'api']
  const type = sourceTypes.includes(raw?.type as ScreenDataSourceType)
    ? (raw?.type as ScreenDataSourceType)
    : 'mock'
  const headers = toRecord(raw?.headers)

  return {
    type,
    json: toString(raw?.json),
    api: toString(raw?.api),
    method: raw?.method === 'POST' ? 'POST' : 'GET',
    body: toString(raw?.body),
    refreshInterval: toNumber(raw?.refreshInterval, 0),
    ...(headers
      ? {
          headers: Object.fromEntries(
            Object.entries(headers).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
          ),
        }
      : {}),
  }
}

const normalizeComponentOptions = (
  value: unknown,
): ScreenComponent['options'] | undefined => {
  const raw = toRecord(value)
  if (!raw) return undefined
  const options = Object.fromEntries(
    Object.entries(raw).filter((entry): entry is [string, string | number | boolean] => {
      const optionValue = entry[1]
      return (
        typeof optionValue === 'string' ||
        typeof optionValue === 'number' ||
        typeof optionValue === 'boolean'
      )
    }),
  )
  return Object.keys(options).length > 0 ? options : undefined
}

const normalizeComponent = (value: unknown): ScreenComponent | null => {
  const raw = toRecord(value)
  if (!raw) return null
  const options = normalizeComponentOptions(raw.options)

  return {
    id: toString(raw.id) || createId('component'),
    ...(typeof raw.type === 'string' ? { type: raw.type } : {}),
    ...(typeof raw.name === 'string' ? { name: raw.name } : {}),
    label: toString(raw.label, '未命名组件'),
    ...(typeof raw.icon === 'string' ? { icon: raw.icon } : {}),
    isPreset: raw.isPreset === true,
    ...(typeof raw.width === 'number' || raw.width === null ? { width: raw.width } : {}),
    ...(options ? { options } : {}),
    dataSource: normalizeDataSource(raw.dataSource),
    navigateTo: normalizeNavigateTo(raw.navigateTo),
  }
}

const normalizeZone = (value: unknown): ScreenZone => {
  const raw = toRecord(value)
  const props = toRecord(raw?.props)
  const width = typeof props?.width === 'number' && props.width > 0 ? props.width : null
  return {
    components: Array.isArray(raw?.components)
      ? raw.components
          .map(normalizeComponent)
          .filter((component): component is ScreenComponent => component !== null)
      : [],
    props: {
      title: toString(props?.title),
      background: toString(props?.background, '#1a1a2e'),
      plain: props?.plain === true,
      navigateTo: normalizeNavigateTo(props?.navigateTo),
      ...(width ? { width } : {}),
    },
  }
}

const normalizeHeaderZone = (value: unknown): ScreenHeaderZone => {
  const raw = toRecord(value)
  const config = toRecord(raw?.config)
  const legacyComponent = Array.isArray(raw?.components) ? raw.components[0] : null
  return {
    component: normalizeComponent(raw?.component ?? legacyComponent),
    config: {
      noPadding: config?.noPadding === true,
      heightMode: config?.heightMode === 'fixed' ? 'fixed' : 'auto',
      height: toNumber(config?.height, 120),
    },
  }
}

const normalizeConfig = (value: unknown): ScreenConfig => {
  const raw = toRecord(value)
  const template = layoutTemplates.some((entry) => entry.id === raw?.template)
    ? (raw?.template as ScreenTemplate)
    : 'two-column'
  const zones = Array.isArray(raw?.zones) ? raw.zones.map(normalizeZone) : []
  const zoneCount = getTemplateZoneCount(template)

  return {
    template,
    screenWidth: toNumber(raw?.screenWidth, 1920),
    screenHeight: toNumber(raw?.screenHeight, 1080),
    zones: Array.from(
      { length: zoneCount },
      (_, zoneIndex) => zones[zoneIndex] ?? createDefaultZones(1)[0]!,
    ),
    headerZone: normalizeHeaderZone(raw?.headerZone),
    mapZone: normalizeMapZone(raw?.mapZone),
  }
}

const normalizeVersion = (value: unknown, fallbackVersion: string): ScreenVersion | null => {
  const raw = toRecord(value)
  if (!raw) return null
  return {
    version: toString(raw.version, fallbackVersion),
    config: normalizeConfig(raw.config ?? raw),
    published: raw.published === true,
    enabled: raw.enabled === true,
    ...(typeof raw.publishedAt === 'string' ? { publishedAt: raw.publishedAt } : {}),
  }
}

const normalizeMapZone = (value: unknown): ScreenMapZone => {
  const raw = toRecord(value)
  const config = toRecord(raw?.config)
  return {
    component: normalizeComponent(raw?.component),
    config: {
      fullscreen: config?.fullscreen === true,
      opacity: Math.min(1, Math.max(0.1, toNumber(config?.opacity, 0.9))),
      contentOpacity: Math.min(1, Math.max(0.1, toNumber(config?.contentOpacity, 1))),
    },
  }
}

export const normalizeScreens = (value: unknown): BigScreen[] => {
  if (!Array.isArray(value)) return []

  return value.flatMap((item, index) => {
    const raw = toRecord(item)
    if (!raw) return []

    const legacyVersion = toString(raw.version, 'v1.0')
    const rawVersions = Array.isArray(raw.versions)
      ? raw.versions
          .map((entry, entryIndex) => normalizeVersion(entry, `v1.${entryIndex}`))
          .filter((entry): entry is ScreenVersion => entry !== null)
      : []

    // 兼容旧版扁平结构：自动包装成单个版本
    const versions: ScreenVersion[] = rawVersions.length
      ? rawVersions
      : [
          {
            version: legacyVersion,
            config: normalizeConfig(raw),
            published: raw.published === true,
            enabled: raw.enabled !== false,
            ...(typeof raw.publishedAt === 'string' ? { publishedAt: raw.publishedAt } : {}),
          },
        ]

    let enabledFound = false
    versions.forEach((entry) => {
      if (!entry.enabled) return
      if (enabledFound) entry.enabled = false
      else enabledFound = true
    })

    const current =
      versions.find((entry) => entry.version === legacyVersion) ??
      versions.find((entry) => entry.enabled) ??
      versions[0]!
    const config = cloneScreenConfig(current.config)

    return [
      {
        id: toString(raw.id) || createId('screen'),
        name: toString(raw.name, `大屏 ${index + 1}`),
        isMainScreen: raw.isMainScreen === true,
        versions,
        version: current.version,
        template: config.template,
        screenWidth: config.screenWidth,
        screenHeight: config.screenHeight,
        zones: config.zones,
        headerZone: config.headerZone,
        mapZone: config.mapZone,
        enabled: current.enabled,
        published: current.published,
        ...(current.publishedAt ? { publishedAt: current.publishedAt } : {}),
      },
    ]
  })
}
