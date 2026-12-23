import { defineAsyncComponent, shallowRef, type Component } from 'vue'
import ChartLine from './presets/ChartLine.vue'
import ChartBar from './presets/ChartBar.vue'
import ChartPie from './presets/ChartPie.vue'
import DataTable from './presets/DataTable.vue'
import TextBlock from './presets/TextBlock.vue'
import ImageBlock from './presets/ImageBlock.vue'
import { registerCustomComponentOptions, type ComponentOption } from './component-options'
import type { ScreenComponent } from './types'

export interface PresetComponentDefinition {
  type: string
  label: string
  icon: string
  isPreset: true
}

export interface CustomComponentDefinition {
  name: string
  label: string
  isPreset: false
  /** 组件源文件相对项目根目录的路径，便于配置页定位 */
  path: string
  width?: number
  options?: ComponentOption[]
}

export const presetComponents: PresetComponentDefinition[] = [
  { type: 'chart-line', label: '折线图', icon: 'DataLine', isPreset: true },
  { type: 'chart-bar', label: '柱状图', icon: 'Histogram', isPreset: true },
  { type: 'chart-pie', label: '饼图', icon: 'PieChart', isPreset: true },
  { type: 'table', label: '数据表格', icon: 'Grid', isPreset: true },
  { type: 'text', label: '指标文本', icon: 'Document', isPreset: true },
  { type: 'image', label: '图片', icon: 'Picture', isPreset: true },
  { type: 'map-chart', label: '高德地图', icon: 'MapLocation', isPreset: true },
]

const presetComponentMap: Record<string, Component> = {
  'chart-line': ChartLine,
  'chart-bar': ChartBar,
  'chart-pie': ChartPie,
  table: DataTable,
  text: TextBlock,
  image: ImageBlock,
  // 地图依赖高德 SDK、polygon-clipping 与行政区 GeoJSON，按需加载避免拖慢配置页首屏
  'map-chart': defineAsyncComponent(() => import('./presets/MapChart.vue')),
}

const customComponentMap = shallowRef<Record<string, Component>>({})
export const customComponents = shallowRef<CustomComponentDefinition[]>([])

let customComponentsPromise: Promise<void> | undefined

/** 扩展组件放置于 big-screen/custom 目录后会自动出现在组件面板。 */
export function loadCustomComponents(): Promise<void> {
  customComponentsPromise ??= (async () => {
    const modules = import.meta.glob<{ default: Component }>('./custom/*.vue')
    const componentMap: Record<string, Component> = {}
    const definitions: CustomComponentDefinition[] = []

    await Promise.all(
      Object.entries(modules).map(async ([path, load]) => {
        const name = path.split('/').pop()?.replace(/\.vue$/, '') ?? ''
        if (!name) return
        try {
          const module = await load()
          const component = module.default as Component & {
            name?: string
            __name?: string
            label?: string
            options?: ComponentOption[]
          }
          componentMap[name] = component
          if (component.options?.length) {
            registerCustomComponentOptions(name, component.options)
          }
          definitions.push({
            name,
            label: component.label || component.name || component.__name || name,
            isPreset: false,
            path: `src/views/big-screen/custom/${name}.vue`,
            options: component.options,
          })
        } catch (error) {
          console.error(`加载自定义大屏组件 ${name} 失败：`, error)
        }
      }),
    )

    customComponentMap.value = componentMap
    customComponents.value = definitions.sort((a, b) => a.label.localeCompare(b.label, 'zh-CN'))
  })()
  return customComponentsPromise
}

export function resolveScreenComponent(component: ScreenComponent): Component | undefined {
  if (component.isPreset) return component.type ? presetComponentMap[component.type] : undefined
  return component.name ? customComponentMap.value[component.name] : undefined
}

/** 获取自定义组件源文件路径，供配置页定位；预设组件返回 null */
export function getCustomComponentPath(component: ScreenComponent): string | null {
  if (component.isPreset || !component.name) return null
  return (
    customComponents.value.find((item) => item.name === component.name)?.path ??
    `src/views/big-screen/custom/${component.name}.vue`
  )
}

/** 高度由自身内容决定的组件：槽位高度跟随组件，不参与均分 */
const ownHeightCustomComponents = new Set<string>(['centerTopMap'])

export function hasOwnHeight(component: ScreenComponent): boolean {
  return !component.isPreset && !!component.name && ownHeightCustomComponents.has(component.name)
}

/** 绝对定位贴底的组件：槽位需要按组件实际高度撑开并贴到区域底部 */
const dockBottomCustomComponents = new Set<string>(['centerMap'])

export function isDockBottom(component: ScreenComponent): boolean {
  return !component.isPreset && !!component.name && dockBottomCustomComponents.has(component.name)
}
