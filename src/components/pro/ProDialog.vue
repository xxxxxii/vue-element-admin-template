<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    modelValue: boolean
    title?: string
    width?: string | number
    confirmText?: string
    cancelText?: string
    /** 父组件手动控制的确定按钮 loading */
    confirmLoading?: boolean
    /** 隐藏底部按钮区 */
    hideFooter?: boolean
    closeOnClickModal?: boolean
  }>(),
  {
    title: '提示',
    width: '500px',
    confirmText: '确定',
    cancelText: '取消',
    confirmLoading: false,
    hideFooter: false,
    closeOnClickModal: false,
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'confirm'): void
  (e: 'cancel'): void
}>()

const visible = computed({
  get: () => props.modelValue,
  set: (val: boolean) => emit('update:modelValue', val),
})

const handleConfirm = () => emit('confirm')

const handleCancel = () => {
  visible.value = false
  emit('cancel')
}

defineExpose({
  open: () => (visible.value = true),
  close: () => (visible.value = false),
})
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="title"
    :width="width"
    :close-on-click-modal="closeOnClickModal"
    destroy-on-close
  >
    <slot />
    <template v-if="!hideFooter" #footer>
      <slot name="footer">
        <el-button @click="handleCancel">{{ cancelText }}</el-button>
        <el-button type="primary" :loading="confirmLoading" @click="handleConfirm">
          {{ confirmText }}
        </el-button>
      </slot>
    </template>
  </el-dialog>
</template>
