<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()
</script>

<template>
  <div class="forbidden-view">
    <el-card shadow="never" class="forbidden-card">
      <el-result icon="warning" title="403" sub-title="抱歉，你没有访问该页面的权限">
        <template #extra>
          <el-button type="primary" @click="router.push('/dashboard')">返回首页</el-button>
        </template>
      </el-result>
    </el-card>
  </div>
</template>

<style scoped>
.forbidden-view {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 420px;
}

.forbidden-card {
  width: 100%;
  max-width: 560px;
  border-radius: 12px;
}
</style>
