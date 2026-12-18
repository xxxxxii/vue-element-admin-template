<script setup lang="ts">
import { ref } from 'vue'

import AppSearchBar from '@/components/AppSearchBar.vue'

const keyword = ref('')
const appliedKeyword = ref('')

const search = (value: string) => {
  appliedKeyword.value = value
}

const reset = () => {
  appliedKeyword.value = ''
}
</script>

<template>
  <AppSearchBar
    v-model="keyword"
    placeholder="输入关键词后搜索"
    @search="search"
    @reset="reset"
  />
  <p class="demo-result">当前搜索条件：{{ appliedKeyword || '无' }}</p>
</template>

<style scoped>
.demo-result {
  margin: 12px 0 0;
  color: var(--el-text-color-secondary);
}
</style>
