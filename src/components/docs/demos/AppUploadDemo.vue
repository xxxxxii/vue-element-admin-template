<script setup lang="ts">
import { ref } from 'vue'
import type { UploadRequestHandler, UploadUserFile } from 'element-plus'

import AppUpload from '@/components/AppUpload.vue'

const files = ref<UploadUserFile[]>([])

const simulateUpload: UploadRequestHandler = ({ file, onProgress }) =>
  new Promise((resolve) => {
    let percentage = 0
    const timer = window.setInterval(() => {
      percentage = Math.min(percentage + 20, 100)
      onProgress(
        Object.assign(
          new ProgressEvent('progress', {
            lengthComputable: true,
            loaded: percentage,
            total: 100,
          }),
          { percent: percentage },
        ),
      )
      if (percentage === 100) {
        window.clearInterval(timer)
        resolve({ name: file.name })
      }
    }, 120)
  })
</script>

<template>
  <AppUpload
    v-model="files"
    action="/demo-upload"
    :http-request="simulateUpload"
    :limit="3"
  >
    <el-button type="primary">选择文件</el-button>
    <template #tip>本地模拟上传以展示进度，不会向服务器发送文件。</template>
  </AppUpload>
</template>
