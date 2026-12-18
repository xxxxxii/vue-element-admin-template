import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

import { applyThemeColor } from '@/utils/theme'

/** 布局形态：侧边 / 顶部 / 混合 */
export type LayoutMode = 'side' | 'top' | 'mix'
/** Element Plus 组件默认尺寸 */
export type ComponentSize = 'large' | 'default' | 'small'
/** 界面语言 */
export type LocaleName = 'zh-cn' | 'en'
/** 系统加载动画样式 */
export type LoadingStyle = 'halo' | 'dots' | 'ring'

export interface AppSettings {
  /** 主题色 */
  themeColor: string
  /** 组件默认尺寸 */
  componentSize: ComponentSize
  /** 布局形态 */
  layout: LayoutMode
  /** 界面语言 */
  locale: LocaleName
  /** 侧边 / 混合布局是否显示面包屑导航 */
  showBreadcrumb: boolean
  /** 顶部布局是否显示路由标签 */
  showTagsView: boolean
  /** 系统加载动画样式 */
  loadingStyle: LoadingStyle
  /** 加载动画颜色，空字符串表示跟随主题色 */
  loadingColor: string
}

/** 预设主题色 */
export const PRESET_COLORS = [
  { label: '拂晓蓝', color: '#409eff' },
  { label: '极光绿', color: '#52c41a' },
  { label: '明青', color: '#13c2c2' },
  { label: '日暮黄', color: '#faad14' },
  { label: '火山橙', color: '#fa541c' },
  { label: '薄暮红', color: '#f5222d' },
  { label: '酱紫', color: '#722ed1' },
  { label: '粉红', color: '#eb2f96' },
]

/** 可选加载动画样式 */
export const LOADING_STYLES: Array<{ value: LoadingStyle; labelKey: string }> = [
  { value: 'halo', labelKey: 'settings.loadingHalo' },
  { value: 'dots', labelKey: 'settings.loadingDots' },
  { value: 'ring', labelKey: 'settings.loadingRing' },
]

export const DEFAULT_SETTINGS: AppSettings = {
  themeColor: '#409eff',
  componentSize: 'default',
  layout: 'side',
  locale: 'zh-cn',
  showBreadcrumb: true,
  showTagsView: true,
  loadingStyle: 'halo',
  loadingColor: '',
}

const STORAGE_KEY = 'app-settings'

// 模块级单例，避免 HMR 重复创建观察器
let colorSchemeObserver: MutationObserver | undefined

const readSettings = (): AppSettings => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export const useSettingsStore = defineStore('settings', () => {
  const initial = readSettings()

  const themeColor = ref(initial.themeColor)
  const componentSize = ref<ComponentSize>(initial.componentSize)
  const layout = ref<LayoutMode>(initial.layout)
  const locale = ref<LocaleName>(initial.locale)
  const showBreadcrumb = ref(initial.showBreadcrumb)
  const showTagsView = ref(initial.showTagsView)
  const loadingStyle = ref<LoadingStyle>(initial.loadingStyle)
  const loadingColor = ref(initial.loadingColor)

  // 主题色变更即时写入 CSS 变量；immediate 保证在首屏渲染前生效
  watch(themeColor, applyThemeColor, { immediate: true })

  // 加载动画样式同步到 <html>，便于全局样式按当前样式做分支
  watch(
    loadingStyle,
    (value) => {
      document.documentElement.dataset.loadingStyle = value
    },
    { immediate: true },
  )

  // 自定义加载颜色；留空时移除变量，回退到 base.css 中跟随主题色的默认值
  watch(
    loadingColor,
    (value) => {
      const root = document.documentElement
      if (value) root.style.setProperty('--app-loading-color', value)
      else root.style.removeProperty('--app-loading-color')
    },
    { immediate: true },
  )

  // 亮 / 暗模式切换时重新生成主色色阶，避免暗色模式下沿用亮色浅色阶
  if (typeof MutationObserver !== 'undefined' && !colorSchemeObserver) {
    colorSchemeObserver = new MutationObserver(() => applyThemeColor(themeColor.value))
    colorSchemeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })
  }

  watch(
    [
      themeColor,
      componentSize,
      layout,
      locale,
      showBreadcrumb,
      showTagsView,
      loadingStyle,
      loadingColor,
    ],
    () => {
      const state: AppSettings = {
        themeColor: themeColor.value,
        componentSize: componentSize.value,
        layout: layout.value,
        locale: locale.value,
        showBreadcrumb: showBreadcrumb.value,
        showTagsView: showTagsView.value,
        loadingStyle: loadingStyle.value,
        loadingColor: loadingColor.value,
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    },
  )

  const resetSettings = () => {
    themeColor.value = DEFAULT_SETTINGS.themeColor
    componentSize.value = DEFAULT_SETTINGS.componentSize
    layout.value = DEFAULT_SETTINGS.layout
    locale.value = DEFAULT_SETTINGS.locale
    showBreadcrumb.value = DEFAULT_SETTINGS.showBreadcrumb
    showTagsView.value = DEFAULT_SETTINGS.showTagsView
    loadingStyle.value = DEFAULT_SETTINGS.loadingStyle
    loadingColor.value = DEFAULT_SETTINGS.loadingColor
  }

  return {
    themeColor,
    componentSize,
    layout,
    locale,
    showBreadcrumb,
    showTagsView,
    loadingStyle,
    loadingColor,
    resetSettings,
  }
})
