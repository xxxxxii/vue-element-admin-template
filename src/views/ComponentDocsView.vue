<script setup lang="ts">
import { computed } from 'vue'
import { MdPreview } from 'md-editor-v3'
import 'md-editor-v3/lib/preview.css'

import { documentationFiles } from '@/utils/documentation'

const props = defineProps<{ docSlug: string }>()
const isDark = useDark({
  selector: 'html',
  attribute: 'class',
  valueDark: 'dark',
  valueLight: '',
  storageKey: 'app-color-scheme',
})

const document = computed(() => documentationFiles.find((item) => item.slug === props.docSlug))
</script>

<template>
  <el-card v-if="document" class="document-card" shadow="never">
    <el-tag class="document-card__filename" effect="plain">{{ document.fileName }}</el-tag>
    <MdPreview :model-value="document.content" :theme="isDark ? 'dark' : 'light'" />
  </el-card>
  <el-empty v-else description="找不到该文档" />
</template>

<style scoped>
.document-card {
  margin: 0;
}

.document-card__filename {
  margin-bottom: 12px;
}

.document-card :deep(.md-editor-preview-wrapper) {
  padding: 0;
}

.document-card :deep(.md-editor-code-head) {
  z-index: 1;
}

@media (max-width: 768px) {
  .document-card {
    --el-card-padding: 16px;
  }
}
</style>
