<script lang="ts">
import type { ComponentOption } from "../component-options";

export default {
  label: "监控视频",
  options: [
    {
      key: "videoUrl",
      label: "视频地址",
      type: "text",
      placeholder: "https://example.com/monitor.mp4",
      hint: "留空显示占位；建议使用 mp4，m3u8 需浏览器支持 HLS 播放",
    },
    { key: "cameraName", label: "监控点名称", type: "text", defaultValue: "东门入口" },
    {
      key: "videoHeight",
      label: "视频高度（px）",
      type: "number",
      defaultValue: 220,
      min: 120,
      max: 420,
      step: 20,
    },
    { key: "autoplay", label: "自动播放", type: "switch", defaultValue: true },
  ] satisfies ComponentOption[],
};
</script>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { ScreenComponentOptions } from "../types";

const props = defineProps<{
  title?: string;
  options?: ScreenComponentOptions | null;
}>();

const videoUrl = computed(() => String(props.options?.videoUrl ?? "").trim());
const cameraName = computed(() => String(props.options?.cameraName ?? "").trim() || "监控画面");
const videoHeight = computed(() => {
  const height = Number(props.options?.videoHeight ?? 220);
  return Number.isFinite(height) ? Math.min(420, Math.max(120, height)) : 220;
});
const autoplay = computed(() => props.options?.autoplay !== false);

const videoError = ref(false);

watch(videoUrl, () => {
  videoError.value = false;
});
</script>

<template>
  <div class="map-video">
    <div class="video-header">
      <span class="live-dot" aria-hidden="true"></span>
      <span class="video-name">{{ cameraName }}</span>
      <span class="live-badge">LIVE</span>
    </div>
    <div class="video-body" :style="{ height: `${videoHeight}px` }">
      <video
        v-if="videoUrl && !videoError"
        class="video-player"
        :src="videoUrl"
        :autoplay="autoplay"
        muted
        loop
        playsinline
        controls
        @error="videoError = true"
      ></video>
      <div v-else class="video-empty">
        <svg class="camera-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M4 6.5h9a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 13 17.5H4A1.5 1.5 0 0 1 2.5 16V8A1.5 1.5 0 0 1 4 6.5Zm11.5 4.2 5-2.9a.6.6 0 0 1 .9.5v7.4a.6.6 0 0 1-.9.5l-5-2.9v-2.6Z"
          />
        </svg>
        <span>{{ videoError ? "视频加载失败，请检查视频地址" : "未配置监控视频源" }}</span>
        <small v-if="!videoError">在组件配置中填写视频地址（mp4 / m3u8）</small>
      </div>
    </div>
  </div>
</template>

<style scoped>
.map-video {
  position: absolute;
  bottom: 0;
  width: 100%;
  /* 高度由自身内容决定，外层槽位随之收缩；在弹性槽位中贴底 */
  margin-top: auto;
  flex: none;
  overflow: hidden;
  background: linear-gradient(180deg, rgb(9 20 36 / 86%), rgb(6 13 24 / 92%));
  border: 1px solid rgb(64 158 255 / 22%);
  border-radius: 8px;
  box-shadow:
    0 -6px 24px rgb(0 0 0 / 32%),
    inset 0 0 24px rgb(64 158 255 / 8%);
  backdrop-filter: blur(4px);
}

.video-header {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 6px 12px;
  border-bottom: 1px solid rgb(64 158 255 / 14%);
}

.live-dot {
  width: 8px;
  height: 8px;
  background: #ff5c5c;
  border-radius: 50%;
  box-shadow: 0 0 8px #ff5c5c;
  animation: live-pulse 1.6s ease-in-out infinite;
}

.video-name {
  flex: 1;
  overflow: hidden;
  color: #d7e7ff;
  font-size: 13px;
  letter-spacing: 0.5px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.live-badge {
  flex: none;
  padding: 1px 6px;
  color: #ff8f8f;
  font-size: 10px;
  letter-spacing: 1px;
  border: 1px solid rgb(255 92 92 / 45%);
  border-radius: 3px;
}

.video-body {
  position: relative;
  width: 100%;
  background: #04070d;
}

.video-player {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.video-empty {
  display: flex;
  flex-direction: column;
  gap: 6px;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  color: #7f93b0;
  font-size: 13px;
  background-image: repeating-linear-gradient(
    0deg,
    rgb(64 158 255 / 6%) 0 1px,
    transparent 1px 4px
  );
}

.video-empty small {
  color: #61748f;
  font-size: 11px;
}

.camera-icon {
  width: 28px;
  height: 28px;
  fill: rgb(64 158 255 / 55%);
}

@keyframes live-pulse {
  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0.35;
  }
}

@media (prefers-reduced-motion: reduce) {
  .live-dot {
    animation: none;
  }
}
</style>
