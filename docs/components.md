# 通用组件

项目通过 `unplugin-vue-components` 自动注册 `src/components/` 下的 Vue 组件。在 SFC 模板中可直接使用组件名；若要在 TypeScript 中引用组件实例类型，请在 `<script setup>` 中显式导入。

交互示例可在登录后从「通用组件」菜单打开，也可查看[通用组件页面](/common-components)。Pro 系列封装组件见[封装组件使用指南](/docs/pro-components)及[组件封装演示](/pro-demo)。项目结构与开发流程见[项目使用指南](/docs/usage)，环境配置见[项目配置指南](/docs/project-config)。

## AppEmptyState

统一的空数据展示，底部默认插槽可放置操作按钮。

| 属性          | 类型     | 默认值                 | 说明           |
| ------------- | -------- | ---------------------- | -------------- |
| `title`       | `string` | `暂无数据`             | 空状态标题     |
| `description` | `string` | `当前没有可展示的内容` | 补充说明       |
| `imageSize`   | `number` | `96`                   | 空状态图片尺寸 |

```vue
<AppEmptyState title="没有匹配的数据" description="调整筛选条件后再试试">
  <el-button type="primary" @click="resetSearch">重置筛选</el-button>
</AppEmptyState>
```

## AppStatusTag

按传入的状态选项显示 Element Plus 标签。状态值按严格相等匹配；没有匹配项时显示 `fallback`。

| 属性       | 类型                          | 默认值  | 说明                       |
| ---------- | ----------------------------- | ------- | -------------------------- |
| `value`    | `string \| number \| boolean` | 必填    | 当前状态值                 |
| `options`  | `{ value, label, type? }[]`   | `[]`    | 状态值、文案和标签类型映射 |
| `fallback` | `string`                      | `-`     | 未匹配状态的显示文案       |
| `effect`   | `dark \| light \| plain`      | `light` | 标签主题                   |

`type` 支持 `primary`、`success`、`info`、`warning`、`danger`。

```vue
<script setup lang="ts">
const statusOptions = [
  { value: 1, label: '启用', type: 'success' as const },
  { value: 0, label: '禁用', type: 'info' as const },
]
</script>

<template>
  <AppStatusTag :value="user.status" :options="statusOptions" />
</template>
```

## AppPageHeader

页面标题和描述放在左侧，操作区通过 `actions` 插槽放在右侧；窄屏会自动改为纵向布局。

| 属性          | 类型     | 默认值 | 说明     |
| ------------- | -------- | ------ | -------- |
| `title`       | `string` | 必填   | 页面标题 |
| `description` | `string` | —      | 可选描述 |

```vue
<AppPageHeader title="用户管理" description="管理系统用户与角色">
  <template #actions>
    <el-button type="primary" @click="openCreate">新增用户</el-button>
  </template>
</AppPageHeader>
```

## AppSearchBar

搜索输入框与搜索、重置按钮的组合。`search` 事件携带当前输入值；`reset` 会先把 `v-model` 清空，再发出事件。
可在下方交互预览中输入关键词并操作搜索、重置；对应代码示例仍保留在预览后。

| 属性          | 类型      | 默认值         | 说明                      |
| ------------- | --------- | -------------- | ------------------------- |
| `modelValue`  | `string`  | 必填           | 可使用 `v-model` 双向绑定 |
| `placeholder` | `string`  | `请输入关键词` | 输入提示                  |
| `loading`     | `boolean` | `false`        | 搜索中状态；禁用重置按钮  |
| `clearable`   | `boolean` | `true`         | 是否显示输入框清空按钮    |
| `showReset`   | `boolean` | `true`         | 是否显示重置按钮          |
| `searchText`  | `string`  | `搜索`         | 搜索按钮文案              |
| `resetText`   | `string`  | `重置`         | 重置按钮文案              |

| 事件                | 参数            | 说明                           |
| ------------------- | --------------- | ------------------------------ |
| `search`            | `value: string` | 点击搜索或在输入框按回车时触发 |
| `reset`             | —               | 点击重置时触发                 |
| `update:modelValue` | `value: string` | 更新输入值                     |

`append` 插槽可在按钮后放置额外操作。

<!-- live-demo:app-search-bar -->
```vue
<AppSearchBar
  v-model="keyword"
  :loading="searching"
  placeholder="姓名 / 邮箱"
  @search="loadUsers"
  @reset="loadUsers('')"
/>
```

## AppConfirmButton

点击后先打开 Element Plus 确认框，用户确认后才发出 `confirm` 事件。默认按钮文案也可通过默认插槽覆盖。

| 属性                         | 类型                                  | 默认值          | 说明           |
| ---------------------------- | ------------------------------------- | --------------- | -------------- |
| `message`                    | `string`                              | 必填            | 确认内容       |
| `title`                      | `string`                              | `请确认`        | 确认框标题     |
| `buttonText`                 | `string`                              | `确认`          | 按钮文案       |
| `confirmText` / `cancelText` | `string`                              | `确定` / `取消` | 确认框按钮文案 |
| `buttonType`                 | `ButtonType`                          | `primary`       | 触发按钮类型   |
| `confirmType`                | `warning \| info \| success \| error` | `warning`       | 确认框类型     |
| `disabled`                   | `boolean`                             | `false`         | 是否禁用按钮   |

<!-- live-demo:app-confirm-button -->
```vue
<AppConfirmButton
  message="确定删除这条记录吗？"
  title="删除确认"
  button-text="删除"
  button-type="danger"
  @confirm="deleteRecord"
/>
```

## AppUpload

多文件上传控件，基于 Element Plus Upload。支持逐文件上传进度、总体进度条、`v-model` 文件列表、自动上传和表单提交时手动上传。上传结果保存在每个文件对象的 `response` 字段中。

| 属性              | 类型                                  | 默认值                | 说明                                            |
| ----------------- | ------------------------------------- | --------------------- | ----------------------------------------------- |
| `action`          | `string`                              | 必填                  | 上传接口 URL                                    |
| `name`            | `string`                              | `file`                | multipart 请求中的文件字段名                    |
| `multiple`        | `boolean`                             | `true`                | 是否允许多选                                    |
| `autoUpload`      | `boolean`                             | `true`                | 选择后是否立即上传；设为 `false` 可配合表单提交 |
| `accept`          | `string`                              | `''`                  | 文件选择器的类型过滤，例如 `.pdf,image/*`       |
| `limit`           | `number`                              | —                     | 最多可选文件数                                  |
| `disabled`        | `boolean`                             | `false`               | 是否禁用                                        |
| `listType`        | `text \| picture \| picture-card`     | `text`                | 文件列表样式                                    |
| `headers`         | Element Plus `UploadProps['headers']` | —                     | 请求头                                          |
| `data`            | Element Plus `UploadProps['data']`    | —                     | 随上传请求发送的额外字段                        |
| `withCredentials` | `boolean`                             | `false`               | 是否携带跨域凭据                                |
| `showFileList`    | `boolean`                             | `true`                | 是否显示文件列表                                |
| `drag`            | `boolean`                             | `false`               | 是否启用拖拽上传                                |
| `beforeUpload`    | Element Plus 上传钩子                 | —                     | 上传前校验或转换文件                            |
| `httpRequest`     | `UploadRequestHandler`                | Element Plus 默认请求 | 自定义上传请求                                  |

| 事件       | 参数                    | 说明                           |
| ---------- | ----------------------- | ------------------------------ |
| `change`   | `file, files`           | 文件选取、上传成功或失败时触发 |
| `progress` | `event, file, files`    | 上传进度变化时触发             |
| `success`  | `response, file, files` | 上传成功时触发                 |
| `error`    | `error, file, files`    | 上传失败时触发                 |
| `exceed`   | `selected, files`       | 选中文件数超过 `limit` 时触发  |

默认插槽用于自定义选择文件的触发器，`tip` 插槽用于显示说明。组件通过 `v-model` 绑定 `UploadUserFile[]`。

### 选择后自动上传

适用于选择文件后立即上传、表单提交时只提交服务端返回的文件信息：

<!-- live-demo:app-upload -->
```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { UploadUserFile } from 'element-plus'

const attachments = ref<UploadUserFile[]>([])
const handleUploadSuccess = (response: unknown) => {
  console.log('上传成功', response)
}
</script>

<template>
  <el-form-item label="附件" prop="attachments">
    <AppUpload
      v-model="attachments"
      action="/api/files"
      name="attachments"
      accept=".pdf,image/*"
      :limit="5"
      @success="handleUploadSuccess"
    >
      <el-button type="primary">选择文件</el-button>
      <template #tip>支持 PDF 或图片，最多 5 个文件</template>
    </AppUpload>
  </el-form-item>
</template>
```

上传接口的 URL、multipart 字段名和响应格式由后端决定。提交业务表单时，通常从 `attachments` 中提取服务端响应里的文件 ID 或 URL，而不是直接序列化整个上传文件对象。

### 表单提交时手动上传

将 `auto-upload` 设为 `false`，选中文件后不会立即发请求。表单校验通过后调用组件实例的 `submit()`；该方法返回 Promise，上传成功时解析为文件列表，失败时 reject。

<!-- live-demo:file-preview -->
```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules, UploadFile, UploadUserFile } from 'element-plus'
import AppUpload from '@/components/AppUpload.vue'

const formRef = ref<FormInstance>()
const uploadRef = ref<InstanceType<typeof AppUpload>>()
const form = ref({ attachments: [] as UploadUserFile[] })
const rules: FormRules = {
  attachments: [{ required: true, message: '请先选择文件', trigger: 'change' }],
}

const submitForm = async () => {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  let files: UploadFile[] | undefined
  try {
    files = await uploadRef.value?.submit()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '文件上传失败')
    return
  }

  await saveForm({
    attachments: files?.map((file) => file.response) ?? [],
  })
}
</script>

<template>
  <el-form ref="formRef" :model="form" :rules="rules">
    <el-form-item label="附件" prop="attachments">
      <AppUpload
        ref="uploadRef"
        v-model="form.attachments"
        action="/api/files"
        name="attachments"
        :auto-upload="false"
        :limit="5"
      />
    </el-form-item>
    <el-button type="primary" @click="submitForm">校验并提交</el-button>
  </el-form>
</template>
```

如果在 `ProForm` 中使用 `component: 'upload'`，可通过 `componentProps` 配置上传属性；默认自动上传适合表单字段直接绑定。需要手动控制上传时机时，使用上面的 `el-form-item` + `AppUpload` ref 模式。

```ts
import { reactive } from 'vue'
import type { FormRules } from 'element-plus'
import ProForm from '@/components/pro/ProForm.vue'
import type { FormSchema, ProRecord } from '@/components/pro/types'

const model = reactive<ProRecord>({ attachments: [] })
const rules: FormRules = {
  attachments: [{ required: true, message: '请先选择文件', trigger: 'change' }],
}
const schema: FormSchema[] = [
  {
    prop: 'attachments',
    label: '附件',
    component: 'upload',
    componentProps: {
      action: '/api/files',
      name: 'attachments',
      multiple: true,
      limit: 5,
    },
  },
]
```

```vue
<ProForm v-model="model" :schema="schema" :rules="rules" />
```

自定义 `httpRequest` 时应返回代表上传结果的 Promise；如果需要显示上传进度，自定义请求也需要持续调用传入的 `onProgress` 回调。

## DinertFilePreview · 文件预览

`DinertFilePreview` 通过弹窗预览图片、纯文本、PDF 和 Office 文档（docx、xlsx、pptx）。在通用组件页面可选择本地文件并打开预览。将预览弹窗绑定到 `v-model`，并把浏览器 `File` 对象传给 `file`：

| 属性          | 类型              | 默认值     | 说明                     |
| ------------- | ----------------- | ---------- | ------------------------ |
| `modelValue`  | `boolean`         | 必填       | 控制预览弹窗显示         |
| `file`        | `PreviewSource`   | —          | 待预览文件或文件来源     |
| `fileName`    | `string`          | `''`       | 文件名，用于识别文件类型 |
| `title`       | `string`          | `文件预览` | 弹窗标题                 |
| `dialogWidth` | `string`          | `70%`      | 弹窗宽度                 |
| `plugins`     | `PreviewPlugin[]` | 内置插件   | 自定义文件预览插件       |

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { UploadFile } from 'element-plus'
import DinertFilePreview from '@/components/pro/file-preview'

const previewVisible = ref(false)
const previewFile = ref<File>()
const handleFileChange = (uploadFile: UploadFile) => {
  previewFile.value = uploadFile.raw
}
</script>

<template>
  <el-upload
    :auto-upload="false"
    :on-change="handleFileChange"
  >
    <el-button>选择文件</el-button>
  </el-upload>
  <el-button :disabled="!previewFile" @click="previewVisible = true">
    预览文件
  </el-button>
  <DinertFilePreview
    v-model="previewVisible"
    :file="previewFile"
    :file-name="previewFile?.name"
  />
</template>
```

选择本地文件不会上传文件；若使用远程地址或自定义预览插件，请参考 `PreviewSource` 和 `PreviewPlugin` 类型。

## 加载组件

- `AppSpinner`：可配置尺寸、颜色和加载动画样式的指示器。
- `AppLoading`：路由切换时使用的全屏加载层。
- `AppLoadingOverlay`：表格等局部区域使用的遮罩加载层。
