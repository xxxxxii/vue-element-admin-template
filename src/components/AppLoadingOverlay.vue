<script setup lang="ts">
import AppSpinner from './AppSpinner.vue'

withDefaults(
  defineProps<{
    visible: boolean
    size?: number
    text?: string
  }>(),
  { size: 42 },
)
</script>

<template>
  <Transition name="app-loading-overlay-fade">
    <div v-if="visible" class="app-loading-overlay" role="status" aria-live="polite">
      <AppSpinner :size="size" />
      <p v-if="text" class="app-loading-overlay__text">{{ text }}</p>
    </div>
  </Transition>
</template>

<style scoped>
.app-loading-overlay {
  position: absolute;
  inset: 0;
  z-index: 10;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  border-radius: inherit;
  background-color: color-mix(in srgb, var(--el-bg-color) 62%, transparent);
  backdrop-filter: blur(2px);
}

.app-loading-overlay__text {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.app-loading-overlay-fade-enter-active,
.app-loading-overlay-fade-leave-active {
  transition: opacity 0.15s ease;
}

.app-loading-overlay-fade-enter-from,
.app-loading-overlay-fade-leave-to {
  opacity: 0;
}
</style>
