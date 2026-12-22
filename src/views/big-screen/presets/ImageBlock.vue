<script setup lang="ts">
import { computed } from 'vue'
import { Picture } from '@element-plus/icons-vue'
import type { ScreenComponentOptions, ScreenDataSource } from '../types'
import { useDataSource } from './useDataSource'

interface ImageBlockData {
  src?: string
}

const props = withDefaults(
  defineProps<{
    title?: string
    src?: string
    dataSource?: ScreenDataSource | null
    options?: ScreenComponentOptions | null
  }>(),
  {
    title: '图片',
    src: '',
  },
)

const defaultData: ImageBlockData = { src: '' }

const { data, loading, error } = useDataSource<ImageBlockData>(props, defaultData)

const imageSrc = computed(() => {
  if (props.src) return props.src
  return data.value?.src ?? ''
})

const imageFit = computed(() => {
  const fit = props.options?.fit
  return fit === 'contain' || fit === 'fill' ? fit : 'cover'
})

const onImageError = (event: Event) => {
  if (event.target instanceof HTMLImageElement) {
    event.target.style.display = 'none'
  }
}
</script>

<template>
  <div class="preset-image-block">
    <div v-if="title" class="image-title">{{ title }}</div>
    <div v-if="loading" class="image-loading">加载中...</div>
    <div v-else-if="error" class="image-error">{{ error }}</div>
    <div v-else class="image-wrapper">
      <img v-if="imageSrc" :src="imageSrc" :alt="title" :style="{ objectFit: imageFit }" @error="onImageError" />
      <div v-else class="image-placeholder">
        <el-icon :size="48"><Picture /></el-icon>
        <span>图片组件</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.preset-image-block {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 8px;
  box-sizing: border-box;
}

.image-title {
  color: #e0e6f0;
  font-size: 14px;
  font-weight: 500;
  margin-bottom: 8px;
  padding-left: 4px;
}

.image-wrapper {
  flex: 1;
  overflow: hidden;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.02);
  min-height: 100px;
}

.image-wrapper img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 8px;
}

.image-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  color: #666;
}

.image-placeholder span {
  font-size: 14px;
}

.image-loading,
.image-error {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #999;
  font-size: 13px;
}

.image-error {
  color: #f56c6c;
}
</style>
