<script setup lang="ts">
import { useSettingsStore } from '@/stores/settings'

withDefaults(
  defineProps<{
    size?: number
  }>(),
  { size: 48 },
)

const settings = useSettingsStore()
</script>

<template>
  <span
    class="app-spinner"
    :class="`is-${settings.loadingStyle}`"
    :style="{ '--app-spinner-size': `${size}px` }"
    aria-hidden="true"
  >
    <span class="app-spinner__halo">
      <svg class="app-spinner__logo" viewBox="0 0 261.76 226.69">
        <path d="M161.096.001l-30.225 52.351L100.647.001H-.005l130.877 226.688L261.749.001z" fill="#41b883" />
        <path d="M161.096.001l-30.225 52.351L100.647.001H52.346l78.526 136.01L209.398.001z" fill="#34495e" />
      </svg>
    </span>
    <span class="app-spinner__ring" />
    <span class="app-spinner__dots">
      <i />
      <i />
      <i />
    </span>
  </span>
</template>

<style scoped>
.app-spinner {
  --app-spinner-size: 48px;

  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: var(--app-spinner-size);
  height: var(--app-spinner-size);
  color: var(--app-loading-color, var(--el-color-primary));
}

.app-spinner__halo,
.app-spinner__ring,
.app-spinner__dots {
  display: none;
}

/* 光环脉冲：中心 Logo + 旋转光环 + 扩散涟漪 */
.app-spinner.is-halo .app-spinner__halo {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background-color: color-mix(in srgb, currentColor 10%, transparent);
  animation: app-spinner-breathe 1.6s ease-in-out infinite;
}

.app-spinner.is-halo .app-spinner__halo::before {
  content: '';
  position: absolute;
  inset: calc(var(--app-spinner-size) * -0.06);
  border: 2px solid transparent;
  border-top-color: currentColor;
  border-right-color: color-mix(in srgb, currentColor 45%, transparent);
  border-radius: 50%;
  animation: app-spinner-spin 0.9s linear infinite;
}

.app-spinner.is-halo .app-spinner__halo::after {
  content: '';
  position: absolute;
  inset: 0;
  border: 1px solid currentColor;
  border-radius: 50%;
  opacity: 0.45;
  animation: app-spinner-ripple 1.6s ease-out infinite;
}

.app-spinner__logo {
  width: 46%;
  height: auto;
}

/* Logo 跟随加载颜色，保持动画整体配色一致 */
.app-spinner__logo path:first-child {
  fill: var(--app-loading-color, var(--el-color-primary));
}

.app-spinner__logo path:last-child {
  fill: var(--app-loading-color, var(--el-color-primary));
  opacity: 0.55;
}

/* 渐变环形 */
.app-spinner.is-ring .app-spinner__ring {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: conic-gradient(
    from 0deg,
    transparent 0deg,
    color-mix(in srgb, currentColor 8%, transparent) 100deg,
    currentColor 320deg,
    currentColor 360deg
  );
  -webkit-mask: radial-gradient(
    farthest-side,
    transparent calc(100% - max(3px, var(--app-spinner-size) * 0.08)),
    #000 calc(100% - max(3px, var(--app-spinner-size) * 0.08) + 1px)
  );
  mask: radial-gradient(
    farthest-side,
    transparent calc(100% - max(3px, var(--app-spinner-size) * 0.08)),
    #000 calc(100% - max(3px, var(--app-spinner-size) * 0.08) + 1px)
  );
  animation: app-spinner-spin 0.9s linear infinite;
}

/* 三点跳动 */
.app-spinner.is-dots .app-spinner__dots {
  display: flex;
  align-items: center;
  gap: calc(var(--app-spinner-size) * 0.14);
}

.app-spinner__dots i {
  display: block;
  width: calc(var(--app-spinner-size) * 0.2);
  height: calc(var(--app-spinner-size) * 0.2);
  border-radius: 50%;
  background-color: currentColor;
  animation: app-spinner-bounce 1.2s ease-in-out infinite;
}

.app-spinner__dots i:nth-child(2) {
  animation-delay: 0.15s;
}

.app-spinner__dots i:nth-child(3) {
  animation-delay: 0.3s;
}

@keyframes app-spinner-spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes app-spinner-breathe {
  0%,
  100% {
    transform: scale(0.96);
  }

  50% {
    transform: scale(1.04);
  }
}

@keyframes app-spinner-ripple {
  0% {
    transform: scale(1);
    opacity: 0.45;
  }

  100% {
    transform: scale(1.5);
    opacity: 0;
  }
}

@keyframes app-spinner-bounce {
  0%,
  80%,
  100% {
    transform: translateY(0);
    opacity: 0.45;
  }

  40% {
    transform: translateY(calc(var(--app-spinner-size) * -0.18));
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .app-spinner *,
  .app-spinner *::before,
  .app-spinner *::after {
    animation: none !important;
  }
}
</style>
