<script setup lang="ts">
import { reactive } from 'vue'

import ProForm from '@/components/pro/ProForm.vue'
import type { FormSchema, ProRecord } from '@/components/pro/types'

const model = reactive<ProRecord>({
  name: '',
  role: 'editor',
  enabled: 1,
})

const schema: FormSchema[] = [
  {
    prop: 'name',
    label: '姓名',
    component: 'input',
    componentProps: { placeholder: '请输入姓名', clearable: true },
  },
  {
    prop: 'role',
    label: '角色',
    component: 'select',
    options: [
      { label: '管理员', value: 'admin' },
      { label: '编辑', value: 'editor' },
    ],
  },
  {
    prop: 'enabled',
    label: '启用',
    component: 'switch',
    componentProps: { activeValue: 1, inactiveValue: 0 },
  },
]
</script>

<template>
  <ProForm v-model="model" :schema="schema" inline />
  <pre class="demo-result">{{ JSON.stringify(model, null, 2) }}</pre>
</template>

<style scoped>
.demo-result {
  margin: 12px 0 0;
  padding: 12px;
  overflow: auto;
  border-radius: var(--el-border-radius-base);
  background: var(--el-fill-color-light);
}
</style>
