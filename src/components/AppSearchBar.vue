<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    modelValue: string
    placeholder?: string
    loading?: boolean
    clearable?: boolean
    showReset?: boolean
    searchText?: string
    resetText?: string
  }>(),
  {
    placeholder: '请输入关键词',
    loading: false,
    clearable: true,
    showReset: true,
    searchText: '搜索',
    resetText: '重置',
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  search: [value: string]
  reset: []
}>()

const search = () => emit('search', props.modelValue)

const reset = () => {
  emit('update:modelValue', '')
  emit('reset')
}
</script>

<template>
  <div class="app-search-bar">
    <el-input
      :model-value="modelValue"
      :placeholder="placeholder"
      :clearable="clearable"
      @update:model-value="emit('update:modelValue', $event)"
      @keyup.enter="search"
    />
    <el-button type="primary" :loading="loading" @click="search">{{ searchText }}</el-button>
    <el-button v-if="showReset" :disabled="loading" @click="reset">{{ resetText }}</el-button>
    <slot name="append" />
  </div>
</template>

<style scoped>
.app-search-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.app-search-bar :deep(.el-input) {
  flex: 1 1 220px;
  width: auto;
  min-width: 180px;
}

.app-search-bar :deep(.el-button + .el-button) {
  margin-left: 0;
}
</style>
