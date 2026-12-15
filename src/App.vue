<script setup lang="ts">
import { watchEffect } from 'vue'

import AppLoading from '@/components/AppLoading.vue'
import { useRouteLoading } from '@/composables/useRouteLoading'
import { useI18n } from '@/locales'
import { useSettingsStore } from '@/stores/settings'

const settings = useSettingsStore()
const { epLocale } = useI18n()
const { visible: routeLoading } = useRouteLoading()

// 同步 <html lang>，便于浏览器与读屏工具识别当前语言
watchEffect(() => {
  document.documentElement.lang = settings.locale === 'en' ? 'en' : 'zh-CN'
})
</script>

<template>
  <el-config-provider :locale="epLocale" :size="settings.componentSize">
    <RouterView />
    <AppLoading :visible="routeLoading" />
  </el-config-provider>
</template>
