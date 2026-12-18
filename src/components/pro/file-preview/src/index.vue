<template>
  <el-dialog
    v-model="innerVisible"
    :title="title"
    :width="dialogWidth"
    append-to-body
    destroy-on-close
  >
    <div class="file-preview__body" v-loading="loading">
      <OpenFileViewer
        v-if="innerVisible"
        :file="file"
        :file-name="fileName"
        :plugins="resolvedPlugins"
        width="100%"
        height="70vh"
        fit="contain"
        toolbar
        theme="auto"
        @load="loading = false"
        @error="loading = false"
      />
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { OpenFileViewer } from "@open-file-viewer/vue";
import {
  imagePlugin,
  textPlugin,
  pdfPlugin,
  officePlugin,
  type PreviewPlugin,
  type PreviewSource,
} from "@open-file-viewer/core";
import "@open-file-viewer/core/style.css";

import pdfWorkerSrc from "pdfjs-dist/build/pdf.worker.mjs?url";
import pdfLegacyWorkerSrc from "pdfjs-dist/legacy/build/pdf.worker.mjs?url";

defineOptions({
  name: "DinertFilePreview",
});

const props = withDefaults(
  defineProps<{
    // 弹窗可见性（v-model）
    modelValue: boolean;
    // 需要预览的文件对象
    file?: PreviewSource;
    // 文件名称，缺省时由 file 推断
    fileName?: string;
    // 弹窗标题
    title?: string;
    // 弹窗宽度
    dialogWidth?: string;
    // 自定义预览插件，缺省时使用内置通用插件
    plugins?: PreviewPlugin[];
  }>(),
  {
    file: undefined,
    fileName: "",
    title: "文件预览",
    dialogWidth: "70%",
    plugins: undefined,
  }
);

const emit = defineEmits<{
  (e: "update:modelValue", value: boolean): void;
}>();

const loading = ref(true);

// el-dialog 的 v-model 双向绑定
const innerVisible = computed({
  get: () => props.modelValue,
  set: (val: boolean) => emit("update:modelValue", val),
});

// 默认拦截常见文件类型：图片 / 纯文本 / PDF / 办公文档（docx、xlsx、pptx）
const defaultPlugins: PreviewPlugin[] = [
  imagePlugin(),
  textPlugin(),
  pdfPlugin({ workerSrc: pdfWorkerSrc, legacyWorkerSrc: pdfLegacyWorkerSrc }),
  officePlugin(),
];

const resolvedPlugins = computed<PreviewPlugin[]>(
  () => props.plugins ?? defaultPlugins
);
</script>

<style scoped>
.file-preview__body {
  min-height: 70vh;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>