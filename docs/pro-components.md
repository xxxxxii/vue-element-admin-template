# 封装组件

`Pro*` 组件位于 `src/components/pro/`，用于复用常见后台页面模式。可在登录后从「组件封装」菜单查看[交互示例](/pro-demo)。基础通用组件见[通用组件使用指南](/docs/components)。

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

## ProForm

以 schema 生成表单字段，使用 `v-model` 绑定数据，`rules` 遵循 Element Plus `FormRules`。支持 `input`、`textarea`、`select`、`date-picker`（含日期范围）、`switch`、`number`、`radio`、`checkbox` 和 `upload`。

需要动态更新下拉选项时，可将 schema 声明为 `computed`，在选项源变化时生成新 schema，ProForm 会同步更新选项：
可直接操作下面的表单预览，查看表单值如何随输入变化。

<!-- live-demo:pro-form -->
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

## ProTable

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

### 迁移到其他项目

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

## ProDialog

基于 Element Plus Dialog 封装，使用 `v-model` 控制显示，通过默认插槽放置表单或内容。组件只负责弹窗展示和发出 `confirm` / `cancel` 事件；提交逻辑、错误处理和 loading 状态由父组件负责。
下面的弹窗示例可直接打开、编辑并确认。

<!-- live-demo:pro-dialog -->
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

## ProDescriptions

`columns` 可直接复用 `ProForm` 的 schema；`component`、`componentProps`、`options`、`rangeKey` 和 `show` 会用于详情值展示。`select`、`radio`、`checkbox` 会将选中值转换为选项标签。带表单组件配置时默认使用 4 列，表单的 24 等分 `span` 会映射到详情布局；若 schema 来自 inline ProForm，传入 `inline` 以沿用未配置 span 时的默认宽度。传入 `column` 可自定义列数。传统详情列仍支持 `formatter`、`span` 和 `#item-<prop>` 插槽。

```vue
<ProDescriptions :columns="formSchema" :data="user" :column="4" />
```

## ProRemoteSelect 与 ProTableSelect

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
下面的下拉表格使用本地示例数据，可搜索、选择并观察绑定值变化。

<!-- live-demo:pro-table-select -->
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
