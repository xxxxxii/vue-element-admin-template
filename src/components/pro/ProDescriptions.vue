<script setup lang="ts">
import type { ProDescriptionsColumn, ProRecord } from './types'

withDefaults(
  defineProps<{
    columns: ProDescriptionsColumn[]
    data: ProRecord
    /** 每行展示几列 */
    column?: number
    title?: string
    border?: boolean
  }>(),
  {
    column: 2,
    border: true,
  },
)
</script>

<template>
  <el-descriptions :title="title" :column="column" :border="border">
    <el-descriptions-item
      v-for="col in columns"
      :key="col.prop || col.label"
      :label="col.label"
      :span="col.span"
    >
      <!-- 自定义内容插槽：#item-<prop>="{ value, data }" -->
      <slot
        v-if="col.slot"
        :name="`item-${col.prop}`"
        :value="col.prop ? data[col.prop] : undefined"
        :data="data"
      />
      <template v-else-if="col.formatter">
        {{ col.formatter(data) }}
      </template>
      <template v-else>
        {{ col.prop ? data[col.prop] : '-' }}
      </template>
    </el-descriptions-item>
  </el-descriptions>
</template>
