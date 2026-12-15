<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

import AppConfirmButton from '@/components/AppConfirmButton.vue'
import AppEmptyState from '@/components/AppEmptyState.vue'
import AppPageHeader from '@/components/AppPageHeader.vue'
import AppSearchBar from '@/components/AppSearchBar.vue'
import AppStatusTag from '@/components/AppStatusTag.vue'

const keyword = ref('')
const appliedKeyword = ref('')
const searchLoading = ref(false)

const statusOptions = [
  { value: 1, label: '启用', type: 'success' as const },
  { value: 0, label: '禁用', type: 'info' as const },
  { value: 'pending', label: '待审核', type: 'warning' as const },
]

const search = async (value: string) => {
  searchLoading.value = true
  try {
    await new Promise((resolve) => setTimeout(resolve, 300))
    appliedKeyword.value = value
  } finally {
    searchLoading.value = false
  }
}

const resetSearch = () => {
  appliedKeyword.value = ''
}

const confirmAction = () => {
  ElMessage.success('已确认操作')
}
</script>

<template>
  <div class="common-components-view">
    <AppPageHeader
      title="通用组件"
      description="可复用的基础页面组件，支持通过插槽和属性进行组合。"
    >
      <template #actions>
        <el-button type="primary" @click="ElMessage.info('页面操作示例')">页面操作</el-button>
      </template>
    </AppPageHeader>

    <el-card class="demo-card" shadow="never">
      <template #header>AppSearchBar · 搜索工具栏</template>
      <AppSearchBar
        v-model="keyword"
        :loading="searchLoading"
        placeholder="输入关键词后按回车或点击搜索"
        @search="search"
        @reset="resetSearch"
      />
      <p class="demo-result">当前搜索条件：{{ appliedKeyword || '无' }}</p>
    </el-card>

    <el-card class="demo-card" shadow="never">
      <template #header>AppStatusTag · 状态标签</template>
      <div class="demo-row">
        <AppStatusTag
          v-for="option in statusOptions"
          :key="String(option.value)"
          :value="option.value"
          :options="statusOptions"
        />
        <AppStatusTag value="unknown" :options="statusOptions" />
      </div>
    </el-card>

    <el-card class="demo-card" shadow="never">
      <template #header>AppEmptyState · 空状态</template>
      <AppEmptyState title="没有匹配的数据" description="调整关键词后再试试">
        <el-button type="primary" @click="keyword = ''">清空关键词</el-button>
      </AppEmptyState>
    </el-card>

    <el-card class="demo-card" shadow="never">
      <template #header>AppConfirmButton · 确认操作按钮</template>
      <AppConfirmButton
        message="确认执行此操作吗？"
        button-text="执行操作"
        @confirm="confirmAction"
      />
    </el-card>
  </div>
</template>

<style scoped>
.demo-card + .demo-card {
  margin-top: 16px;
}

.demo-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.demo-result {
  margin: 12px 0 0;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}
</style>
