<script setup lang="ts">
import { defineAsyncComponent, ref } from 'vue'
import type { UploadFile } from 'element-plus'

const DinertFilePreview = defineAsyncComponent(() => import('@/components/pro/file-preview'))
const visible = ref(false)
const file = ref<File>()

const handleFileChange = (uploadFile: UploadFile) => {
  file.value = uploadFile.raw
}
</script>

<template>
  <div class="preview-actions">
    <el-upload
      accept=".docx,.gif,.jpeg,.jpg,.md,.pdf,.png,.pptx,.txt,.webp,.xlsx"
      :auto-upload="false"
      :limit="1"
      :on-change="handleFileChange"
    >
      <el-button>选择本地文件</el-button>
    </el-upload>
    <el-button type="primary" :disabled="!file" @click="visible = true">预览文件</el-button>
  </div>
  <DinertFilePreview v-if="visible" v-model="visible" :file="file" :file-name="file?.name" />
</template>

<style scoped>
.preview-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 8px;
}
</style>
