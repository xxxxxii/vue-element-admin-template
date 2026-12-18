# 通用组件使用指南

项目通过 `unplugin-vue-components` 自动注册 `src/components/` 下的 Vue 组件。在 SFC 模板中可直接使用组件名；若要在 TypeScript 中引用组件实例类型，请在 `<script setup>` 中显式导入。

交互示例可在登录后从「通用组件」菜单打开，也可查看[通用组件页面](/common-components)。项目结构与开发流程见[项目使用指南](/docs/usage)，环境配置见[项目配置指南](/docs/project-config)。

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

## ProTable 分页多选

在列配置中添加 `type: 'selection'`，分页切换、调整每页条数或刷新数据时会保留已选行，已选数量显示在表格底部。请为数据提供稳定且唯一的 `rowKey`，默认值为 `id`。已选行可通过表格实例的 `getSelectedRows()` 获取；设置 `reserveSelection: false` 可关闭该列的跨页保留。

```ts
const columns: ProTableColumn[] = [
  { type: 'selection', width: 55 },
  { prop: 'name', label: '姓名' },
]
```

```vue
<ProTable ref="tableRef" :columns="columns" :request="fetchUsers" row-key="id" />
```

## Pro 业务组件

以下组件位于 `src/components/pro/`，用于复用常见后台页面模式。可在「组件封装」菜单下查看实际交互示例。

### ProForm

以 schema 生成表单字段，使用 `v-model` 绑定数据，`rules` 遵循 Element Plus `FormRules`。支持 `input`、`textarea`、`select`、`date-picker`（含日期范围）、`switch`、`number`、`radio`、`checkbox` 和 `upload`。

需要动态更新下拉选项时，可将 schema 声明为 `computed`，在选项源变化时生成新 schema，ProForm 会同步更新选项：

```vue
<script setup lang="ts">
import { reactive } from 'vue'
import type { FormSchema, ProRecord } from '@/components/pro/types'

const model = reactive<ProRecord>({ name: '', status: 1 })
const schema: FormSchema[] = [
  { prop: 'name', label: '姓名', component: 'input' },
  { prop: 'status', label: '状态', component: 'switch' },
]
</script>

<template>
  <ProForm v-model="model" :schema="schema" />
</template>
```

日期范围不配置 `rangeKey` 时，选择器数组直接绑定到 `model[prop]`；配置 `rangeKey: [startKey, endKey]` 后，数组会映射到表单 model 的两个顶层字段（不会写入 `model[prop]` 对象），并从这两个字段读取初始值。配置 `rangeKey` 时默认使用 `daterange`，清空时两个字段设为 `null`：

```ts
const model = reactive({
  createdAt: [],
  startDate: null,
  endDate: null,
})
const schema: FormSchema[] = [
  {
    prop: 'createdAt',
    label: '创建时间',
    component: 'date-picker',
    componentProps: { type: 'daterange' },
  },
  {
    prop: 'startDate',
    label: '更新时间',
    component: 'date-picker',
    rangeKey: ['startDate', 'endDate'],
  },
]
```

`showLabel` 默认为 `true`，设为 `false` 可隐藏字段标签。`inline` 模式下，字段宽度按 24 等分计算：优先使用 schema 的 `span`，其次读取 `componentProps.span`，两者都未设置时默认为 6；`span` 仅用于布局，不会透传给字段组件。设置 `componentProps.style.width` 时，字段项会按控件宽度自适应，不受默认 `span: 6` 挤压。宽度根据表单容器自动调整：容器不超过 760px 时两列，不超过 480px 时单列。字段内容可通过 `#item-<prop>` 插槽自定义，插槽参数为 `{ value, model, item }`，自定义内容仍保留表单项的 label 和校验：

```vue
<ProForm v-model="model" :schema="schema" inline>
  <template #item-name="{ model }">
    <el-input v-model="model.name" placeholder="自定义字段内容" />
  </template>
</ProForm>
```

实例提供 `validate()`、`resetFields()`、`clearValidate()`、`getFieldsValue()` 和 `formRef`，可在提交前校验、重置或清除校验状态。

### ProTable

`columns` 定义列，`request` 接收 `{ page, pageSize, ...搜索字段 }` 并返回 `{ list, total }`。`searchColumns` 可配置搜索表单，搜索字段未配置 `span` 时默认使用 6（24 等分网格中的四分之一）；非内联按钮模式下，搜索区域宽度不超过 760px 时使用两列，不超过 480px 时使用单列。搜索字段设置 `componentProps.style.width` 时会按指定宽度渲染。`searchActionsInline` 为 `true` 时，搜索/重置按钮紧跟查询条件；为 `false` 时按钮靠搜索栏最右侧。`rowKey` 应指向记录中稳定且唯一的字段。请求失败时组件会清空当前表格数据并触发 `request-error`；截图失败时触发 `screenshot-error`。

```ts
const columns: ProTableColumn[] = [
  { type: 'selection', width: 55 },
  { prop: 'name', label: '姓名' },
  { prop: 'email', label: '邮箱' },
]
```

可通过 `#cell-<prop>` 插槽自定义单元格，例如 `#cell-name="{ row }"`。组件实例提供 `reload()`、`fetchData()`、`getQuery()` 和 `getSelectedRows()`；带 `type: 'selection'` 的列默认支持跨页保留选中，底部显示已选数量。设置 `reserveSelection: false` 可关闭。

列设置支持拖拽排序、显示/隐藏、固定位置和列宽调整。可在表头拖动列边界调整宽度，调整结果会同步到列设置并持久化；列顺序和宽度均按 `columnSettingKey`（默认当前页面路径）保存。

加载时默认显示居中的旋转图标；可用 `loading` 插槽替换遮罩内的内容：

```vue
<ProTable :columns="columns" :request="fetchUsers">
  <template #loading>
    <div class="table-loading">正在加载用户...</div>
  </template>
</ProTable>
```

#### 迁移到其他项目

ProTable 的搜索区使用 ProForm；ProForm 的上传字段使用 AppUpload。复制时保留以下相对目录结构：

```text
components/
  AppUpload.vue
  pro/
    ProTable.vue
    ProForm.vue
    types.ts
```

组件不依赖本项目的路由、请求模块或加载遮罩。目标项目需安装 Vue、Element Plus、`@element-plus/icons-vue` 和 `html-to-image`；数据请求通过 `request` 属性传入，业务错误可通过 `request-error` 事件处理。若不需要搜索区，可省略 `searchColumns`，但 ProTable 文件仍需与 ProForm 文件保持相对路径。

### ProDialog

基于 Element Plus Dialog 封装，使用 `v-model` 控制显示，通过默认插槽放置表单或内容。组件只负责弹窗展示和发出 `confirm` / `cancel` 事件；提交逻辑、错误处理和 loading 状态由父组件负责。

```vue
<script setup lang="ts">
import { ref } from 'vue'

const visible = ref(false)
const confirmLoading = ref(false)

const saveUser = async () => {
  confirmLoading.value = true
  try {
    await saveUserRequest()
    visible.value = false
  } finally {
    confirmLoading.value = false
  }
}
</script>

<template>
<ProDialog
  v-model="visible"
  title="编辑用户"
  :confirm-loading="confirmLoading"
  @confirm="saveUser"
>
  <UserForm />
</ProDialog>
</template>
```

`hide-footer` 可隐藏默认按钮；`confirm-loading` 控制确定按钮的 loading。复制 [ProDialog.vue](../src/components/pro/ProDialog.vue) 到其他项目时，不需要复制项目请求、状态管理或表单代码；组件本身依赖 Vue 与 Element Plus。

### ProDescriptions

`columns` 可直接复用 `ProForm` 的 schema；`component`、`componentProps`、`options`、`rangeKey` 和 `show` 会用于详情值展示。`select`、`radio`、`checkbox` 会将选中值转换为选项标签。带表单组件配置时默认使用 4 列，表单的 24 等分 `span` 会映射到详情布局；若 schema 来自 inline ProForm，传入 `inline` 以沿用未配置 span 时的默认宽度。传入 `column` 可自定义列数。传统详情列仍支持 `formatter`、`span` 和 `#item-<prop>` 插槽。

```vue
<ProDescriptions :columns="formSchema" :data="user" :column="4" />
```

### ProRemoteSelect 与 ProTableSelect

- `ProRemoteSelect` 封装远程搜索下拉，`request` 接收 `{ keyword, page, pageSize }`，返回 `{ list: [{ label, value }], total }`；支持单选、多选和加载更多。
- `ProTableSelect` 在下拉面板中展示可搜索、分页的表格，`request` 返回 `{ list, total }`；通过 `rowKey`、`labelKey` 配置记录标识和已选项展示字段。
- 可通过 `table-max-height` 设置下拉表格最大高度，默认 `240`。

两个组件都支持 `v-model`、`initialOptions` 回显已有值，并通过 `change` 事件通知选择变化。
`ProTableSelect` 的触发框和面板控件会跟随系统设置中的组件尺寸。
`ProTableSelect` 多选时可设置 `collapse-tags`，仅展示首个已选标签，其余数量以 `+N` 显示。
多选时还可通过 `max-select-count` 限制最多选择数量；达到上限后，未选项会禁用，已选项仍可取消。
多选勾选会立即更新 `v-model`；点击“取消”会恢复打开面板前的选择，点击“确定”则保留当前选择并关闭面板。
查询条件可通过 `#search` 插槽自定义，插槽参数为 `{ params, search, reset }`；`params` 会合并到 `request` 的查询参数中：
若筛选项本身也包含下拉弹层（如 `el-select`），请设置 `:teleported="false"`，避免弹层被识别为 ProTableSelect 面板外部点击。

```vue
<ProTableSelect v-model="userId" :request="request" :columns="columns">
  <template #search="{ params, search, reset }">
    <el-input
      :model-value="String(params.name ?? '')"
      placeholder="姓名"
      @update:model-value="params.name = $event"
      @keyup.enter="search"
    />
    <el-select
      :model-value="String(params.role ?? '')"
      placeholder="角色"
      clearable
      :teleported="false"
      @update:model-value="params.role = $event"
    >
      <el-option label="管理员" value="管理员" />
      <el-option label="编辑" value="编辑" />
    </el-select>
    <el-button type="primary" @click="search">查询</el-button>
    <el-button @click="reset">重置</el-button>
  </template>
</ProTableSelect>
```

## 加载组件

- `AppSpinner`：可配置尺寸、颜色和加载动画样式的指示器。
- `AppLoading`：路由切换时使用的全屏加载层。
- `AppLoadingOverlay`：表格等局部区域使用的遮罩加载层。

若只需统一的空状态、状态标签、页面标题、搜索栏、确认按钮或上传控件，请参考本文前面的 `App*` 组件章节。
