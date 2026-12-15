<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import { useI18n } from '@/locales'

const route = useRoute()
const { t } = useI18n()

// 直接从当前路由 meta 读取标题，避免同组件复用时静态 props 不更新
const title = computed(() => {
  const key = route.meta?.title
  return key ? t(String(key)) : ''
})
</script>

<template>
  <div class="placeholder-view">
    <el-card shadow="never" class="placeholder-card">
      <el-empty
        :description="title ? `${title} - ${t('placeholder.building')}` : t('placeholder.building')"
      >
        <template #image>
          <el-icon :size="64" color="var(--el-color-primary-light-5)">
            <Document />
          </el-icon>
        </template>
      </el-empty>
    </el-card>
  </div>
</template>

<style scoped>
.placeholder-view {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 420px;
}

.placeholder-card {
  width: 100%;
  max-width: 560px;
  border-radius: 12px;
}
</style>
