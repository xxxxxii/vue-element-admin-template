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
    /**
     * 确定回调：返回 Promise 时，ProDialog 自动管理确定按钮 loading，
     * 直到 Promise 结束（成功/失败均重置）。是否关闭弹窗由回调自行决定。
     * 若未提供，则仅触发 @confirm 事件，loading 由父组件通过 confirmLoading 控制。
     * 注意：prop 名不能以 on 开头，否则会被 Vue 当作对应事件的监听器。
     */
    submit?: () => void | Promise<unknown>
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

const internalLoading = ref(false)
const loading = computed(() => props.confirmLoading || internalLoading.value)

const handleConfirm = async () => {
  if (props.submit) {
    internalLoading.value = true
    try {
      await props.submit()
    } catch {
      // 错误通常已在请求拦截器统一提示，这里吞掉避免未处理的 Promise 拒绝
    } finally {
      internalLoading.value = false
    }
    return
  }
  emit('confirm')
}

const handleCancel = () => {
  visible.value = false
  emit('cancel')
}

watch(visible, (val) => {
  if (!val) internalLoading.value = false
})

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
        <el-button type="primary" :loading="loading" @click="handleConfirm">
          {{ confirmText }}
        </el-button>
      </slot>
    </template>
  </el-dialog>
</template>
