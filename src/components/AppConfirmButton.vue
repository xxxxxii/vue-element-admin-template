<script setup lang="ts">
import { ElMessageBox } from 'element-plus'

type ConfirmType = 'warning' | 'info' | 'success' | 'error'
type ButtonType = 'primary' | 'success' | 'warning' | 'danger' | 'info'

const props = withDefaults(
  defineProps<{
    message: string
    title?: string
    buttonText?: string
    confirmText?: string
    cancelText?: string
    buttonType?: ButtonType
    confirmType?: ConfirmType
    disabled?: boolean
  }>(),
  {
    title: '请确认',
    buttonText: '确认',
    confirmText: '确定',
    cancelText: '取消',
    buttonType: 'primary',
    confirmType: 'warning',
    disabled: false,
  },
)

const emit = defineEmits<{
  confirm: []
}>()

const loading = ref(false)

const handleClick = async () => {
  if (loading.value || props.disabled) return

  loading.value = true
  try {
    await ElMessageBox.confirm(props.message, props.title, {
      confirmButtonText: props.confirmText,
      cancelButtonText: props.cancelText,
      type: props.confirmType,
    })
    emit('confirm')
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') throw error
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <el-button :type="buttonType" :disabled="disabled" :loading="loading" @click="handleClick">
    <slot>{{ buttonText }}</slot>
  </el-button>
</template>
