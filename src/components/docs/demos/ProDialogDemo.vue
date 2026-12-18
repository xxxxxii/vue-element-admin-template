<script setup lang="ts">
import { ref } from 'vue'

import ProDialog from '@/components/pro/ProDialog.vue'

const visible = ref(false)
const name = ref('')
const savedName = ref('')

const save = () => {
  savedName.value = name.value || '（空）'
  visible.value = false
}
</script>

<template>
  <el-button type="primary" @click="visible = true">打开编辑弹窗</el-button>
  <span class="demo-result">已保存：{{ savedName || '无' }}</span>
  <ProDialog v-model="visible" title="编辑名称" @confirm="save">
    <el-input v-model="name" placeholder="输入一个名称" />
  </ProDialog>
</template>

<style scoped>
.demo-result {
  margin-left: 12px;
  color: var(--el-text-color-secondary);
}
</style>
