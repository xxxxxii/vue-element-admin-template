<script setup lang="ts">
import { ref } from 'vue'

import ProTableSelect from '@/components/pro/ProTableSelect.vue'
import type {
  ProOptionValue,
  ProRecord,
  ProRemoteQuery,
  ProSelectOption,
  ProTableColumn,
} from '@/components/pro/types'

const users: ProRecord[] = [
  { id: 1, name: '张三', email: 'zhangsan@example.com' },
  { id: 2, name: '李四', email: 'lisi@example.com' },
  { id: 3, name: '王五', email: 'wangwu@example.com' },
  { id: 4, name: '赵六', email: 'zhaoliu@example.com' },
  { id: 5, name: '钱七', email: 'qianqi@example.com' },
]

const value = ref<ProOptionValue[]>([1])
const columns: ProTableColumn[] = [
  { prop: 'id', label: 'ID', width: 60 },
  { prop: 'name', label: '姓名', width: 90 },
  { prop: 'email', label: '邮箱', minWidth: 170 },
]
const initialOptions: ProSelectOption[] = [{ label: '张三', value: 1 }]

const request = async ({ keyword, page, pageSize }: ProRemoteQuery) => {
  const filtered = users.filter((user) => String(user.name).includes(keyword.trim()))
  const start = (page - 1) * pageSize
  return { list: filtered.slice(start, start + pageSize), total: filtered.length }
}
</script>

<template>
  <ProTableSelect
    v-model="value"
    multiple
    collapse-tags
    :max-select-count="2"
    :request="request"
    :columns="columns"
    :initial-options="initialOptions"
    :page-size="3"
    placeholder="选择用户（最多 2 个）"
    style="width: 320px; max-width: 100%"
  />
  <p class="demo-result">当前选中 ID：{{ JSON.stringify(value) }}</p>
</template>

<style scoped>
.demo-result {
  margin: 12px 0 0;
  color: var(--el-text-color-secondary);
}
</style>
