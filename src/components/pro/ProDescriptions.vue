<script setup lang="ts">
import { computed } from 'vue'
import type { ProDescriptionsColumn, ProRecord } from './types'

const props = withDefaults(
  defineProps<{
    columns: ProDescriptionsColumn[]
    data: ProRecord
    /** 每行展示几列 */
    column?: number
    /** columns 使用 inline ProForm schema 时传入 */
    inline?: boolean
    title?: string
    border?: boolean
  }>(),
  {
    border: true,
    inline: false,
  },
)

const descriptionsColumn = computed(
  () => props.column ?? (props.columns.some((column) => column.component) ? 4 : 2),
)

const visibleColumns = computed(() =>
  props.columns.filter((column) => {
    if (typeof column.show === 'function') return column.show(props.data)
    return column.show !== false
  }),
)

const getColumnSpan = (column: ProDescriptionsColumn) => {
  if (!column.component) return column.span
  const configuredSpan = column.span ?? column.componentProps?.span
  const span =
    typeof configuredSpan === 'number' ? configuredSpan : props.inline ? 6 : 24
  return Math.max(1, Math.min(descriptionsColumn.value, Math.round((span / 24) * descriptionsColumn.value)))
}

const getValue = (column: ProDescriptionsColumn) => {
  if (column.rangeKey) return column.rangeKey.map((key) => props.data[key])
  return column.prop ? props.data[column.prop] : undefined
}

const getDisplayValue = (column: ProDescriptionsColumn) => {
  const value = getValue(column)
  if (value === undefined || value === null || value === '') return '-'

  if (
    column.component === 'select' ||
    column.component === 'radio' ||
    column.component === 'checkbox'
  ) {
    const values = Array.isArray(value) ? value : [value]
    return values
      .map((item) => column.options?.find((option) => Object.is(option.value, item))?.label ?? item)
      .join('、')
  }

  if (column.component === 'switch') {
    const activeValue = column.componentProps?.activeValue ?? true
    const inactiveValue = column.componentProps?.inactiveValue ?? false
    const activeText = column.componentProps?.activeText
    const inactiveText = column.componentProps?.inactiveText
    if (Object.is(value, activeValue) && typeof activeText === 'string') return activeText
    if (Object.is(value, inactiveValue) && typeof inactiveText === 'string') return inactiveText
  }

  if (Array.isArray(value)) return value.join('、')
  return String(value)
}
</script>

<template>
  <el-descriptions :title="title" :column="descriptionsColumn" :border="border">
    <el-descriptions-item
      v-for="col in visibleColumns"
      :key="col.prop ?? col.label"
      :label="col.label"
      :span="getColumnSpan(col)"
    >
      <!-- 自定义内容插槽：#item-<prop>="{ value, data }" -->
      <slot
        v-if="col.slot"
        :name="`item-${col.prop}`"
        :value="getValue(col)"
        :data="data"
      />
      <template v-else-if="col.formatter">
        {{ col.formatter(data) }}
      </template>
      <template v-else>
        {{ getDisplayValue(col) }}
      </template>
    </el-descriptions-item>
  </el-descriptions>
</template>
