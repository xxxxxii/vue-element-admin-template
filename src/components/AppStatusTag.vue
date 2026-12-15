<script setup lang="ts">
type StatusValue = string | number | boolean
type TagType = 'primary' | 'success' | 'info' | 'warning' | 'danger'

interface StatusOption {
  value: StatusValue
  label: string
  type?: TagType
}

const props = withDefaults(
  defineProps<{
    value: StatusValue
    options?: StatusOption[]
    fallback?: string
    effect?: 'dark' | 'light' | 'plain'
  }>(),
  {
    options: () => [],
    fallback: '-',
    effect: 'light',
  },
)

const status = computed(() => props.options.find((option) => option.value === props.value))
</script>

<template>
  <el-tag :type="status?.type ?? 'info'" :effect="effect">
    {{ status?.label ?? fallback }}
  </el-tag>
</template>
