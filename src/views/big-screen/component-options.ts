import { shallowRef } from 'vue'

import type { ScreenComponent, ScreenComponentOptionValue } from './types'
import { mapRegionOptions } from './map-regions'
import { mapStyleOptions } from './map-styles'

export type ComponentOptionType = 'text' | 'textarea' | 'number' | 'switch' | 'select' | 'color'

export interface ComponentOptionChoice {
  label: string
  value: string | number
}

/** 组件级配置项定义：配置页据此自动生成表单，组件据此读取取值 */
export interface ComponentOption {
  key: string
  label: string
  type: ComponentOptionType
  defaultValue?: ScreenComponentOptionValue
  min?: number
  max?: number
  step?: number
  placeholder?: string
  hint?: string
  choices?: ComponentOptionChoice[]
}

/** 预设组件的配置项 */
export const presetComponentOptions: Record<string, ComponentOption[]> = {
  'chart-line': [
    { key: 'smooth', label: '平滑曲线', type: 'switch', defaultValue: true },
    { key: 'area', label: '面积填充', type: 'switch', defaultValue: true },
    { key: 'showLegend', label: '显示图例', type: 'switch', defaultValue: true },
  ],
  'chart-bar': [
    { key: 'showLegend', label: '显示图例', type: 'switch', defaultValue: true },
    { key: 'showValue', label: '柱顶数值', type: 'switch', defaultValue: false },
    { key: 'barWidth', label: '柱宽（%）', type: 'number', defaultValue: 30, min: 10, max: 80, step: 5 },
  ],
  'chart-pie': [
    { key: 'ring', label: '环形图', type: 'switch', defaultValue: true },
    { key: 'showLegend', label: '显示图例', type: 'switch', defaultValue: true },
    { key: 'showLabel', label: '显示标签', type: 'switch', defaultValue: false },
  ],
  table: [
    { key: 'striped', label: '斑马纹', type: 'switch', defaultValue: true },
    { key: 'compact', label: '紧凑模式', type: 'switch', defaultValue: false },
  ],
  text: [
    { key: 'valueSize', label: '数值字号（px）', type: 'number', defaultValue: 24, min: 12, max: 48, step: 1 },
    {
      key: 'align',
      label: '对齐方式',
      type: 'select',
      defaultValue: 'center',
      choices: [
        { label: '居中', value: 'center' },
        { label: '左对齐', value: 'left' },
      ],
    },
  ],
  image: [
    {
      key: 'fit',
      label: '填充方式',
      type: 'select',
      defaultValue: 'cover',
      choices: [
        { label: '裁剪填满', value: 'cover' },
        { label: '完整显示', value: 'contain' },
        { label: '拉伸', value: 'fill' },
      ],
    },
  ],
  'map-chart': [
    {
      key: 'region',
      label: '地图区域',
      type: 'select',
      defaultValue: 'china',
      choices: mapRegionOptions,
    },
    {
      key: 'mapStyle',
      label: '底图样式',
      type: 'select',
      defaultValue: 'dark',
      choices: mapStyleOptions,
      hint: '高德 JS API，需在 .env 中配置 VITE_AMAP_KEY',
    },
    { key: 'showArea', label: '区域面图层', type: 'switch', defaultValue: true },
    { key: 'showBorder', label: '区域边界图层', type: 'switch', defaultValue: true },
    {
      key: 'borderWidth',
      label: '边界宽度',
      type: 'number',
      defaultValue: 1.5,
      min: 0.5,
      max: 4,
      step: 0.5,
    },
    {
      key: 'zoomScale',
      label: '缩放比例',
      type: 'number',
      defaultValue: 1,
      min: 0.5,
      max: 3,
      step: 0.1,
      hint: '1 为自动适配所选区域，越大越近',
    },
    { key: 'maskEnabled', label: '区域外遮罩', type: 'switch', defaultValue: true },
    {
      key: 'maskColor',
      label: '遮罩颜色',
      type: 'color',
      defaultValue: '#030a14',
      hint: '开启区域外遮罩后生效',
    },
    {
      key: 'maskOpacity',
      label: '遮罩不透明度',
      type: 'number',
      defaultValue: 0.66,
      min: 0,
      max: 1,
      step: 0.05,
      hint: '开启区域外遮罩后生效',
    },
    { key: 'view3D', label: '3D 视角', type: 'switch', defaultValue: false },
    {
      key: 'pitch',
      label: '俯仰角',
      type: 'number',
      defaultValue: 45,
      min: 0,
      max: 70,
      step: 5,
      hint: '开启 3D 视角后生效',
    },
    {
      key: 'rotation',
      label: '旋转角',
      type: 'number',
      defaultValue: 0,
      min: 0,
      max: 360,
      step: 5,
      hint: '开启 3D 视角后生效',
    },
    { key: 'roam', label: '鼠标缩放拖动', type: 'switch', defaultValue: true },
  ],
}

const customComponentOptions = shallowRef<Record<string, ComponentOption[]>>({})

/** 自定义组件加载时注册自身配置项 */
export function registerCustomComponentOptions(name: string, options: ComponentOption[]): void {
  customComponentOptions.value = { ...customComponentOptions.value, [name]: options }
}

export function getComponentOptions(component: ScreenComponent): ComponentOption[] {
  if (component.isPreset) return presetComponentOptions[component.type ?? ''] ?? []
  return customComponentOptions.value[component.name ?? ''] ?? []
}

const fallbackValue = (type: ComponentOptionType): ScreenComponentOptionValue => {
  if (type === 'number') return 0
  if (type === 'switch') return false
  return ''
}

export function getOptionValue(
  component: ScreenComponent,
  option: ComponentOption,
): ScreenComponentOptionValue {
  return component.options?.[option.key] ?? option.defaultValue ?? fallbackValue(option.type)
}

export function getBooleanOption(component: ScreenComponent, option: ComponentOption): boolean {
  const value = getOptionValue(component, option)
  return value === true || value === 'true'
}

export function getNumberOption(component: ScreenComponent, option: ComponentOption): number {
  const value = getOptionValue(component, option)
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export function getStringOption(component: ScreenComponent, option: ComponentOption): string {
  const value = getOptionValue(component, option)
  return typeof value === 'string' ? value : String(value)
}

export function setOptionValue(
  component: ScreenComponent,
  option: ComponentOption,
  value: ScreenComponentOptionValue,
): void {
  component.options = { ...(component.options ?? {}), [option.key]: value }
}

/** 恢复默认值：清空已保存的配置项 */
export function resetComponentOptions(component: ScreenComponent): void {
  component.options = {}
}
