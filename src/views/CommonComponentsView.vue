<script setup lang="ts">
import { defineAsyncComponent, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import type {
  FormInstance,
  FormRules,
  UploadFile,
  UploadRequestHandler,
  UploadUserFile,
} from 'element-plus'

import AppConfirmButton from '@/components/AppConfirmButton.vue'
import AppEmptyState from '@/components/AppEmptyState.vue'
import AppPageHeader from '@/components/AppPageHeader.vue'
import AppSearchBar from '@/components/AppSearchBar.vue'
import AppStatusTag from '@/components/AppStatusTag.vue'
import AppUpload from '@/components/AppUpload.vue'

const DinertFilePreview = defineAsyncComponent(
  () => import('@/components/pro/file-preview'),
)

const keyword = ref('')
const appliedKeyword = ref('')
const searchLoading = ref(false)
const automaticFiles = ref<UploadUserFile[]>([])
const uploadForm = reactive({ attachments: [] as UploadUserFile[] })
const uploadFormRef = ref<FormInstance>()
const uploadRef = ref<InstanceType<typeof AppUpload>>()
const previewVisible = ref(false)
const previewFile = ref<File>()

const uploadRules: FormRules = {
  attachments: [{ required: true, message: '请先选择文件', trigger: 'change' }],
}

const demoHttpRequest: UploadRequestHandler = ({ file, onProgress }) =>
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
        resolve({ name: file.name, url: `/demo-files/${encodeURIComponent(file.name)}` })
      }
    }, 120)
  })

const statusOptions = [
  { value: 1, label: '启用', type: 'success' as const },
  { value: 0, label: '禁用', type: 'info' as const },
  { value: 'pending', label: '待审核', type: 'warning' as const },
]

const search = async (value: string) => {
  searchLoading.value = true
  try {
    await new Promise((resolve) => setTimeout(resolve, 300))
    appliedKeyword.value = value
  } finally {
    searchLoading.value = false
  }
}

const resetSearch = () => {
  appliedKeyword.value = ''
}

const confirmAction = () => {
  ElMessage.success('已确认操作')
}

const submitUploadForm = async () => {
  const valid = await uploadFormRef.value?.validate().catch(() => false)
  if (!valid) return

  try {
    const files = await uploadRef.value?.submit()
    if (files) ElMessage.success(`已完成 ${files.length} 个文件上传，表单可提交`)
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '文件上传失败')
  }
}

const handlePreviewFileChange = (file: UploadFile) => {
  previewFile.value = file.raw
}

const clearPreviewFile = () => {
  previewFile.value = undefined
}
</script>

<template>
  <div class="common-components-view">
    <AppPageHeader
      title="通用组件"
      description="可复用的基础页面组件，支持通过插槽和属性进行组合。"
    >
      <template #actions>
        <el-button type="primary" @click="ElMessage.info('页面操作示例')">页面操作</el-button>
      </template>
    </AppPageHeader>

    <el-card class="demo-card" shadow="never">
      <template #header>AppSearchBar · 搜索工具栏</template>
      <AppSearchBar
        v-model="keyword"
        :loading="searchLoading"
        placeholder="输入关键词后按回车或点击搜索"
        @search="search"
        @reset="resetSearch"
      />
      <p class="demo-result">当前搜索条件：{{ appliedKeyword || '无' }}</p>
    </el-card>

    <el-card class="demo-card" shadow="never">
      <template #header>AppStatusTag · 状态标签</template>
      <div class="demo-row">
        <AppStatusTag
          v-for="option in statusOptions"
          :key="String(option.value)"
          :value="option.value"
          :options="statusOptions"
        />
        <AppStatusTag value="unknown" :options="statusOptions" />
      </div>
    </el-card>

    <el-card class="demo-card" shadow="never">
      <template #header>AppEmptyState · 空状态</template>
      <AppEmptyState title="没有匹配的数据" description="调整关键词后再试试">
        <el-button type="primary" @click="keyword = ''">清空关键词</el-button>
      </AppEmptyState>
    </el-card>

    <el-card class="demo-card" shadow="never">
      <template #header>AppConfirmButton · 确认操作按钮</template>
      <AppConfirmButton
        message="确认执行此操作吗？"
        button-text="执行操作"
        @confirm="confirmAction"
      />
    </el-card>

    <el-card class="demo-card" shadow="never">
      <template #header>AppUpload · 自动多文件上传</template>
      <AppUpload
        v-model="automaticFiles"
        action="/demo-upload"
        :http-request="demoHttpRequest"
        accept="image/*,.pdf"
        :limit="5"
      >
        <el-button type="primary">选择多个文件</el-button>
        <template #tip>选择后自动上传；演示页使用模拟请求展示进度。</template>
      </AppUpload>
    </el-card>

    <el-card class="demo-card" shadow="never">
      <template #header>AppUpload · 表单手动上传</template>
      <el-form
        ref="uploadFormRef"
        :model="uploadForm"
        :rules="uploadRules"
        label-width="90px"
        class="upload-form"
      >
        <el-form-item label="附件" prop="attachments">
          <AppUpload
            ref="uploadRef"
            v-model="uploadForm.attachments"
            action="/demo-upload"
            :http-request="demoHttpRequest"
            :auto-upload="false"
            :limit="3"
          >
            <el-button type="primary">选择附件</el-button>
            <template #tip>先选择文件，再提交表单触发上传。</template>
          </AppUpload>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="submitUploadForm">校验并上传</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="demo-card" shadow="never">
      <template #header>DinertFilePreview · 文件预览</template>
      <div class="preview-actions">
        <el-upload
          accept=".docx,.gif,.jpeg,.jpg,.md,.pdf,.png,.pptx,.txt,.webp,.xlsx"
          :auto-upload="false"
          :limit="1"
          :on-change="handlePreviewFileChange"
          :on-remove="clearPreviewFile"
        >
          <el-button>选择文件</el-button>
        </el-upload>
        <el-button
          type="primary"
          :disabled="!previewFile"
          @click="previewVisible = true"
        >
          预览文件
        </el-button>
      </div>
      <DinertFilePreview
        v-if="previewVisible"
        v-model="previewVisible"
        :file="previewFile"
        :file-name="previewFile?.name"
      />
      <p class="demo-result">支持预览图片、文本、PDF 和 Office 文档。</p>
    </el-card>
  </div>
</template>

<style scoped>
.demo-card + .demo-card {
  margin-top: 16px;
}

.demo-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.demo-result {
  margin: 12px 0 0;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.upload-form {
  max-width: 640px;
}

.preview-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 12px;
}
</style>
