import { computed } from 'vue'
import zhCnLocale from 'element-plus/es/locale/lang/zh-cn'
import enLocale from 'element-plus/es/locale/lang/en'

import { useSettingsStore, type LocaleName } from '@/stores/settings'
import zhCn from './zh-cn'
import en from './en'

export type MessageKey = keyof typeof zhCn

const messages: Record<LocaleName, Record<MessageKey, string>> = {
  'zh-cn': zhCn,
  en,
}

const elementLocales = {
  'zh-cn': zhCnLocale,
  en: enLocale,
}

/**
 * 轻量 i18n：字典随 settings.locale 响应式切换。
 * 未命中的 key 回退中文，再回退 key 本身，便于排查遗漏。
 */
export function useI18n() {
  const settings = useSettingsStore()

  const t = (key: MessageKey | string): string => {
    const dict = messages[settings.locale] as Record<string, string>
    return dict[key] ?? (zhCn as Record<string, string>)[key] ?? key
  }

  // 供 ElConfigProvider 使用，切换语言后 Element Plus 内置文案同步变化
  const epLocale = computed(() => elementLocales[settings.locale])

  return { t, epLocale }
}
