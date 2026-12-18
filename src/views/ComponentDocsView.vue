<script setup lang="ts">
import { computed, defineAsyncComponent } from 'vue'
import type { Component } from 'vue'
import { MdPreview } from 'md-editor-v3'
import 'md-editor-v3/lib/preview.css'

import { documentationFiles } from '@/utils/documentation'

const demoComponents: Record<string, Component> = {
  'app-search-bar': defineAsyncComponent(() => import('@/components/docs/demos/AppSearchBarDemo.vue')),
  'app-confirm-button': defineAsyncComponent(
    () => import('@/components/docs/demos/AppConfirmButtonDemo.vue'),
  ),
  'app-upload': defineAsyncComponent(() => import('@/components/docs/demos/AppUploadDemo.vue')),
  'file-preview': defineAsyncComponent(() => import('@/components/docs/demos/FilePreviewDemo.vue')),
  'pro-form': defineAsyncComponent(() => import('@/components/docs/demos/ProFormDemo.vue')),
  'pro-dialog': defineAsyncComponent(() => import('@/components/docs/demos/ProDialogDemo.vue')),
  'pro-table-select': defineAsyncComponent(
    () => import('@/components/docs/demos/ProTableSelectDemo.vue'),
  ),
}

const props = defineProps<{ docSlug: string }>()
const isDark = useDark({
  selector: 'html',
  attribute: 'class',
  valueDark: 'dark',
  valueLight: '',
  storageKey: 'app-color-scheme',
})

const document = computed(() => documentationFiles.find((item) => item.slug === props.docSlug))
const sections = computed(() => {
  const content = document.value?.content
  if (!content) return []

  const result: Array<
    | { type: 'markdown'; key: string; content: string }
    | { type: 'demo'; key: string; demo: string }
  > = []
  const marker = /^<!-- live-demo:([a-z0-9-]+) -->[ \t]*$/gm
  let lastIndex = 0
  let index = 0

  for (const match of content.matchAll(marker)) {
    const markerIndex = match.index ?? 0
    const markdown = content.slice(lastIndex, markerIndex).trim()
    if (markdown) result.push({ type: 'markdown', key: `markdown-${index}`, content: markdown })

    const demo = match[1]
    if (demo) result.push({ type: 'demo', key: `demo-${index}`, demo })
    lastIndex = markerIndex + match[0].length
    index += 1
  }

  const markdown = content.slice(lastIndex).trim()
  if (markdown) result.push({ type: 'markdown', key: `markdown-${index}`, content: markdown })
  return result
})
</script>

<template>
  <el-card v-if="document" class="document-card" shadow="never">
    <el-tag class="document-card__filename" effect="plain">{{ document.fileName }}</el-tag>
    <template v-for="section in sections" :key="section.key">
      <MdPreview
        v-if="section.type === 'markdown'"
        :id="`docs-${document.slug}-${section.key}`"
        :model-value="section.content"
        :theme="isDark ? 'dark' : 'light'"
      />
      <div v-else class="document-demo">
        <div class="document-demo__label">交互预览</div>
        <component
          :is="demoComponents[section.demo]"
          v-if="demoComponents[section.demo]"
        />
        <el-alert
          v-else
          :title="`未注册文档示例：${section.demo}`"
          type="error"
          :closable="false"
        />
      </div>
    </template>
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

.document-demo {
  margin: 16px 0;
  padding: 16px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--el-border-radius-base);
  background: var(--el-fill-color-blank);
}

.document-demo__label {
  margin-bottom: 12px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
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
