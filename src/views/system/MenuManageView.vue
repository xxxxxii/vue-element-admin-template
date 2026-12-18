<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormItemRule, FormRules } from 'element-plus'

import ProTable from '@/components/pro/ProTable.vue'
import ProForm from '@/components/pro/ProForm.vue'
import ProDialog from '@/components/pro/ProDialog.vue'
import type { FormSchema, ProRecord, ProTableColumn } from '@/components/pro/types'
import { createMenu, deleteMenu, getMenuTree, updateMenu } from '@/api/menu'
import type { MenuItem, MenuType } from '@/api/types'

const statusOptions = [
  { label: '启用', value: 1 },
  { label: '禁用', value: 0 },
]

const typeMap: Record<MenuType, { label: string; tag: 'primary' | 'success' | 'warning' }> = {
  catalog: { label: '目录', tag: 'warning' },
  menu: { label: '菜单', tag: 'primary' },
  button: { label: '按钮', tag: 'success' },
}

// ===================== 表格列（树形，title 必须是第一列） =====================
const columns: ProTableColumn[] = [
  { prop: 'title', label: '菜单名称', minWidth: 200 },
  {
    prop: 'path',
    label: '路由地址',
    minWidth: 180,
    showOverflowTooltip: true,
    formatter: (row) => String(row.path || '-'),
  },
  { prop: 'permission', label: '权限标识', minWidth: 200, slot: true },
  { prop: 'type', label: '类型', width: 90, slot: true },
  { prop: 'icon', label: '图标', width: 110 },
  { prop: 'sort', label: '排序', width: 80, align: 'center' },
  { prop: 'status', label: '状态', width: 90, slot: true },
  { prop: 'actions', label: '操作', width: 240, fixed: 'right', slot: true },
]

const searchColumns: FormSchema[] = [
  {
    prop: 'keyword',
    label: '关键词',
    component: 'input',
    defaultValue: '',
    componentProps: {
      placeholder: '菜单名称 / 路由地址 / 权限标识',
      clearable: true,
      style: { width: '240px' },
    },
  },
  {
    prop: 'status',
    label: '状态',
    component: 'select',
    defaultValue: '',
    componentProps: { placeholder: '全部', clearable: true, style: { width: '120px' } },
    options: statusOptions,
  },
]

const tableRef = ref<InstanceType<typeof ProTable>>()

// 树形数据不分页，直接返回 { list, total }
const fetchList = async (params: ProRecord, options?: { force?: boolean }) => {
  const list = await getMenuTree({
    keyword: (params.keyword as string) || '',
    status: (params.status as number | undefined) ?? '',
  }, options)
  return { list, total: list.length }
}

// ===================== 上级菜单选项（完整树，用于下拉） =====================
const allMenus = ref<MenuItem[]>([])
const parentOptions = ref<Array<{ label: string; value: number }>>([])

/** 树 -> 带缩进的下拉选项（按钮权限不能作为父级，跳过） */
const flattenToOptions = (
  list: MenuItem[],
  depth = 0,
  result: Array<{ label: string; value: number }> = [],
) => {
  list.forEach((item) => {
    if (item.type === 'button') return
    result.push({ label: `${'　'.repeat(depth)}${depth ? '└ ' : ''}${item.title}`, value: item.id })
    if (item.children?.length) flattenToOptions(item.children, depth + 1, result)
  })
  return result
}

/** 收集某个节点的所有子孙 id（编辑时上级菜单不能选自己或子级） */
const collectDescendantIds = (list: MenuItem[], id: number, result: number[] = []) => {
  list.forEach((item) => {
    if (item.id === id) {
      const walk = (nodes: MenuItem[]) => {
        nodes.forEach((n) => {
          result.push(n.id)
          if (n.children?.length) walk(n.children)
        })
      }
      walk(item.children ?? [])
    } else if (item.children?.length) {
      collectDescendantIds(item.children, id, result)
    }
  })
  return result
}

const loadAllMenus = async () => {
  try {
    allMenus.value = await getMenuTree()
    parentOptions.value = flattenToOptions(allMenus.value)
  } catch {
    // 加载失败时保留空下拉，仅影响上级菜单选择
  }
}

onMounted(loadAllMenus)

// ===================== 新增 / 编辑弹窗 =====================
const formVisible = ref(false)
const formTitle = ref('')
const formSubmitting = ref(false)
const formRef = ref<InstanceType<typeof ProForm>>()
const editingId = ref<number | undefined>(undefined)
const form = reactive<Partial<MenuItem>>({
  parentId: 0,
  title: '',
  path: '',
  icon: '',
  permission: '',
  type: 'menu',
  sort: 1,
  status: 1,
})

// 编辑时排除自己与子孙，避免形成环
const excludeIds = computed(() =>
  editingId.value
    ? [editingId.value, ...collectDescendantIds(allMenus.value, editingId.value)]
    : [],
)

const parentSelectOptions = computed(() => [
  { label: '顶级菜单', value: 0 },
  ...parentOptions.value.filter((opt) => !excludeIds.value.includes(opt.value)),
])

const formSchema = computed<FormSchema[]>(() => [
  {
    prop: 'parentId',
    label: '上级菜单',
    component: 'select',
    componentProps: { placeholder: '请选择上级菜单' },
    options: parentSelectOptions.value,
  },
  {
    prop: 'title',
    label: '菜单名称',
    component: 'input',
    componentProps: {
      placeholder: form.type === 'button' ? '如：新增用户' : '如：用户管理',
    },
  },
  {
    prop: 'type',
    label: '菜单类型',
    component: 'radio',
    componentProps: { style: { marginTop: '6px' } },
    options: [
      { label: '目录', value: 'catalog' },
      { label: '菜单', value: 'menu' },
      { label: '按钮', value: 'button' },
    ],
    span: 24,
  },
  {
    prop: 'path',
    label: '路由地址',
    component: 'input',
    componentProps: { placeholder: '如 /system/user' },
    show: (model: ProRecord) => model.type !== 'button',
  },
  {
    prop: 'permission',
    label: '权限标识',
    component: 'input',
    componentProps: {
      placeholder:
        form.type === 'button' ? '如 system:user:create（必填）' : '可选，如 system:user:view',
    },
  },
  {
    prop: 'icon',
    label: '图标',
    component: 'input',
    componentProps: { placeholder: 'Element Plus 图标名，如 Setting' },
    show: (model: ProRecord) => model.type !== 'button',
  },
  {
    prop: 'sort',
    label: '排序',
    component: 'number',
    componentProps: { min: 0, style: { width: '100%' } },
  },
  {
    prop: 'status',
    label: '状态',
    component: 'switch',
    componentProps: { activeValue: 1, inactiveValue: 0 },
  },
])

// 类型为按钮时：路由地址非必填，权限标识必填
const rules = computed<FormRules>(() => {
  const pathRules: FormItemRule[] =
    form.type === 'button' ? [] : [{ required: true, message: '请输入路由地址', trigger: 'blur' }]
  const permissionRules: FormItemRule[] = [
    {
      pattern: /^[a-z][a-z0-9]*(:[a-z0-9-]+)*$/,
      message: '小写字母/数字，用冒号分隔，如 system:user:create',
      trigger: 'blur',
    },
  ]
  if (form.type === 'button') {
    permissionRules.unshift({ required: true, message: '请输入权限标识', trigger: 'blur' })
  }
  return {
    title: [{ required: true, message: '请输入名称', trigger: 'blur' }],
    path: pathRules,
    permission: permissionRules,
  }
})

const openAdd = (row?: MenuItem) => {
  editingId.value = undefined
  formTitle.value = row ? `新增子菜单（上级：${row.title}）` : '新增菜单'
  Object.assign(form, {
    id: undefined,
    parentId: row?.id ?? 0,
    title: '',
    path: '',
    icon: '',
    permission: '',
    type: 'menu',
    sort: 1,
    status: 1,
  })
  formVisible.value = true
  nextTick(() => formRef.value?.clearValidate())
}

const openEdit = (row: MenuItem) => {
  editingId.value = row.id
  formTitle.value = `编辑菜单（${row.title}）`
  // 逐字段赋值：不能把 children 一并带入表单，否则会回写到树结构导致子级重复
  Object.assign(form, {
    id: row.id,
    parentId: row.parentId,
    title: row.title,
    path: row.path,
    icon: row.icon,
    permission: row.permission,
    type: row.type,
    sort: row.sort,
    status: row.status,
  })
  formVisible.value = true
  nextTick(() => formRef.value?.clearValidate())
}

const submitForm = async () => {
  const valid = await formRef.value?.validate()
  if (!valid) return
  if (form.id) {
    await updateMenu(form.id, form)
    ElMessage.success('更新成功')
  } else {
    await createMenu(form)
    ElMessage.success('新增成功')
  }
  formVisible.value = false
  tableRef.value?.reload()
  loadAllMenus()
}

const handleFormConfirm = async () => {
  formSubmitting.value = true
  try {
    await submitForm()
  } finally {
    formSubmitting.value = false
  }
}

// ===================== 删除 =====================
const handleDelete = (row: MenuItem) => {
  const tip = row.children?.length
    ? `「${row.title}」下还有 ${row.children.length} 个子级，需先删除子级才能删除该节点。确定继续吗？`
    : `确定删除菜单「${row.title}」吗？`
  ElMessageBox.confirm(tip, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      await deleteMenu(row.id)
      ElMessage.success('删除成功')
      tableRef.value?.reload()
      loadAllMenus()
    })
    .catch(() => {})
}
</script>

<template>
  <div class="menu-manage">
    <h1 class="page-title">菜单管理</h1>

    <el-card shadow="never">
      <ProTable
        ref="tableRef"
        :columns="columns"
        :request="fetchList"
        :search-columns="searchColumns"
        :pagination="false"
        :table-props="{
          treeProps: { children: 'children', hasChildren: 'hasChildren' },
          defaultExpandAll: true,
        }"
        row-key="id"
      >
        <template #toolbar>
          <el-button v-permission="'system:menu:create'" type="primary" @click="openAdd()"
            >+ 新增菜单</el-button
          >
        </template>

        <template #cell-permission="{ row }">
          <code v-if="row.permission" class="perm-code">{{ row.permission }}</code>
          <span v-else class="perm-empty">-</span>
        </template>

        <template #cell-type="{ row }">
          <el-tag :type="typeMap[row.type as MenuType]?.tag ?? 'info'" effect="plain">
            {{ typeMap[row.type as MenuType]?.label ?? row.type }}
          </el-tag>
        </template>

        <template #cell-status="{ row }">
          <el-tag :type="row.status === 1 ? 'success' : 'info'">
            {{ row.status === 1 ? '启用' : '禁用' }}
          </el-tag>
        </template>

        <template #cell-actions="{ row }">
          <el-button
            v-if="row.type !== 'button'"
            v-permission="'system:menu:create'"
            link
            type="primary"
            @click="openAdd(row as unknown as MenuItem)"
            >新增子菜单</el-button
          >
          <el-button
            v-permission="'system:menu:update'"
            link
            type="primary"
            @click="openEdit(row as unknown as MenuItem)"
            >编辑</el-button
          >
          <el-button
            v-permission="'system:menu:delete'"
            link
            type="danger"
            @click="handleDelete(row as unknown as MenuItem)"
            >删除</el-button
          >
        </template>
      </ProTable>
    </el-card>

    <ProDialog
      v-model="formVisible"
      :title="formTitle"
      width="560px"
      :confirm-loading="formSubmitting"
      @confirm="handleFormConfirm"
    >
      <el-alert
        v-if="form.type === 'button'"
        type="info"
        :closable="false"
        show-icon
        class="form-tip"
        title="按钮权限不会出现在侧边菜单中，仅用于控制页面内按钮的显示与操作（如 system:user:create）"
      />
      <ProForm
        ref="formRef"
        :schema="formSchema"
        :model-value="form"
        :rules="rules"
        label-width="80px"
      />
    </ProDialog>
  </div>
</template>

<style scoped>
.perm-code {
  padding: 1px 6px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  color: var(--el-text-color-regular);
  background: var(--el-fill-color-light);
  border-radius: 4px;
}

.perm-empty {
  color: var(--el-text-color-placeholder);
}

.form-tip {
  margin-bottom: 16px;
}
</style>
