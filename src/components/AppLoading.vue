<script setup lang="ts">
import AppSpinner from './AppSpinner.vue'
import { useI18n } from '@/locales'

withDefaults(
  defineProps<{
    visible: boolean
    text?: string
    fullscreen?: boolean
  }>(),
  { fullscreen: true },
)

const { t } = useI18n()
</script>

<template>
  <Transition name="app-loading-fade">
    <div
      v-if="visible"
      class="app-loading"
      :class="{ 'is-fullscreen': fullscreen }"
      role="status"
      aria-live="polite"
    >
      <div class="app-loading__content">
        <AppSpinner :size="56" />
        <p class="app-loading__text">{{ text ?? t('loading.text') }}</p>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.app-loading {
  position: absolute;
  inset: 0;
  z-index: 2500;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: color-mix(in srgb, var(--el-bg-color-page) 72%, transparent);
  backdrop-filter: blur(6px);
}

.app-loading.is-fullscreen {
  position: fixed;
}

.app-loading__content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
}

.app-loading__text {
  font-size: 13px;
  letter-spacing: 0.4px;
  color: var(--el-text-color-secondary);
}

.app-loading-fade-enter-active,
.app-loading-fade-leave-active {
  transition: opacity 0.2s ease;
}

.app-loading-fade-enter-from,
.app-loading-fade-leave-to {
  opacity: 0;
}
</style>
