<script setup lang="ts">
import { computed, ref } from 'vue'
import type {
  UploadFile,
  UploadInstance,
  UploadProps,
  UploadProgressEvent,
  UploadRequestHandler,
  UploadUserFile,
} from 'element-plus'

const props = withDefaults(
  defineProps<{
    action: string
    name?: string
    accept?: string
    multiple?: boolean
    autoUpload?: boolean
    disabled?: boolean
    limit?: number
    listType?: UploadProps['listType']
    headers?: UploadProps['headers']
    data?: UploadProps['data']
    withCredentials?: boolean
    showFileList?: boolean
    drag?: boolean
    beforeUpload?: UploadProps['beforeUpload']
    httpRequest?: UploadRequestHandler
  }>(),
  {
    name: 'file',
    accept: '',
    multiple: true,
    autoUpload: true,
    disabled: false,
    listType: 'text',
    withCredentials: false,
    showFileList: true,
    drag: false,
  },
)

const fileList = defineModel<UploadUserFile[]>({ default: () => [] })

const emit = defineEmits<{
  change: [file: UploadFile, files: UploadFile[]]
  progress: [event: UploadProgressEvent, file: UploadFile, files: UploadFile[]]
  success: [response: unknown, file: UploadFile, files: UploadFile[]]
  error: [error: Error, file: UploadFile, files: UploadFile[]]
  exceed: [selected: File[], files: UploadUserFile[]]
}>()

const uploadRef = ref<UploadInstance>()

const isUploading = computed(() => fileList.value.some((file) => file.status === 'uploading'))
const progress = computed(() => {
  if (!fileList.value.length) return 0
  const total = fileList.value.reduce(
    (sum, file) => sum + (file.status === 'success' ? 100 : (file.percentage ?? 0)),
    0,
  )
  return Math.round(total / fileList.value.length)
})

interface SubmitWaiter {
  pending: Set<number>
  errors: Error[]
  promise: Promise<UploadFile[]>
  resolve: (files: UploadFile[]) => void
  reject: (error: Error) => void
}

let submitWaiter: SubmitWaiter | undefined

const finishUpload = (file: UploadFile, error?: Error) => {
  if (!submitWaiter || !submitWaiter.pending.delete(file.uid)) return
  if (error) submitWaiter.errors.push(error)
  if (submitWaiter.pending.size) return

  const waiter = submitWaiter
  submitWaiter = undefined
  if (waiter.errors.length) {
    waiter.reject(waiter.errors[0] ?? new Error('文件上传失败'))
  } else {
    waiter.resolve(fileList.value as UploadFile[])
  }
}

const submit = (): Promise<UploadFile[]> => {
  if (submitWaiter) return submitWaiter.promise

  const failed = fileList.value.find((file) => file.status === 'fail')
  if (failed) return Promise.reject(new Error(`文件「${failed.name}」上传失败，请移除后重试`))

  const pendingFiles = fileList.value.filter(
    (file): file is UploadFile =>
      file.uid !== undefined && (file.status === 'ready' || file.status === 'uploading'),
  )
  if (!pendingFiles.length) return Promise.resolve(fileList.value as UploadFile[])
  if (!uploadRef.value) return Promise.reject(new Error('上传组件尚未就绪'))

  let resolvePromise!: (files: UploadFile[]) => void
  let rejectPromise!: (error: Error) => void
  const promise = new Promise<UploadFile[]>((resolve, reject) => {
    resolvePromise = resolve
    rejectPromise = reject
  })

  submitWaiter = {
    pending: new Set(pendingFiles.map((file) => file.uid)),
    errors: [],
    promise,
    resolve: resolvePromise,
    reject: rejectPromise,
  }
  uploadRef.value.submit()
  return promise
}

const handleChange = (file: UploadFile, files: UploadFile[]) => emit('change', file, files)

const handleProgress = (event: UploadProgressEvent, file: UploadFile, files: UploadFile[]) =>
  emit('progress', event, file, files)

const handleSuccess = (response: unknown, file: UploadFile, files: UploadFile[]) => {
  emit('success', response, file, files)
  finishUpload(file)
}

const handleError = (error: Error, file: UploadFile, files: UploadFile[]) => {
  emit('error', error, file, files)
  finishUpload(file, error)
}

const handleExceed = (selected: File[], files: UploadUserFile[]) => emit('exceed', selected, files)

defineExpose({ submit })
</script>

<template>
  <div class="app-upload">
    <el-upload
      ref="uploadRef"
      v-model:file-list="fileList"
      :action="props.action"
      :name="props.name"
      :accept="props.accept"
      :multiple="props.multiple"
      :auto-upload="props.autoUpload"
      :disabled="props.disabled"
      :limit="props.limit"
      :list-type="props.listType"
      :headers="props.headers"
      :data="props.data"
      :with-credentials="props.withCredentials"
      :show-file-list="props.showFileList"
      :drag="props.drag"
      :before-upload="props.beforeUpload"
      :http-request="props.httpRequest"
      :on-change="handleChange"
      :on-progress="handleProgress"
      :on-success="handleSuccess"
      :on-error="handleError"
      :on-exceed="handleExceed"
    >
      <slot>
        <el-button type="primary" :disabled="disabled">选择文件</el-button>
      </slot>
      <template v-if="$slots.tip" #tip>
        <slot name="tip" />
      </template>
    </el-upload>
    <el-progress
      v-if="isUploading"
      class="app-upload__progress"
      :percentage="progress"
      :stroke-width="6"
    />
  </div>
</template>

<style scoped>
.app-upload__progress {
  max-width: 420px;
  margin-top: 8px;
}
</style>
