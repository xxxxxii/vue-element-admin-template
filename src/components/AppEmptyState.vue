<script setup lang="ts">
withDefaults(
  defineProps<{
    title?: string
    description?: string
    imageSize?: number
  }>(),
  {
    title: '暂无数据',
    description: '当前没有可展示的内容',
    imageSize: 96,
  },
)
</script>

<template>
  <div class="app-empty-state">
    <el-empty :image-size="imageSize">
      <template #description>
        <div class="app-empty-state__copy">
          <p class="app-empty-state__title">{{ title }}</p>
          <p class="app-empty-state__description">{{ description }}</p>
        </div>
      </template>
      <slot />
    </el-empty>
  </div>
</template>

<style scoped>
.app-empty-state__copy {
  display: grid;
  gap: 6px;
}

.app-empty-state__title,
.app-empty-state__description {
  margin: 0;
}

.app-empty-state__title {
  font-size: 15px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.app-empty-state__description {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}
</style>
