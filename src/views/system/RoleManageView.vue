<script setup lang="ts">
import { nextTick, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormRules } from 'element-plus'

import ProTable from '@/components/pro/ProTable.vue'
import ProForm from '@/components/pro/ProForm.vue'
import ProDialog from '@/components/pro/ProDialog.vue'
import ProDescriptions from '@/components/pro/ProDescriptions.vue'
import type {
  FormSchema,
  ProRecord,
  ProTableColumn,
  ProDescriptionsColumn,
} from '@/components/pro/types'
import {
  createRole,
  deleteRole,
  DEFAULT_ROLE_MENU_IDS,
  getRoleList,
  updateRole,
} from '@/api/role'
import { getMenuTree } from '@/api/menu'
import { usePermissionStore } from '@/stores/permission'
import type { MenuItem, RoleItem, RoleQuery } from '@/api/types'

const statusOptions = [
  { label: '启用', value: 1 },
  { label: '禁用', value: 0 },
]

// ===================== 表格列 =====================
const columns: ProTableColumn[] = [
  { type: 'selection', width: 55 },
  { prop: 'id', label: 'ID', width: 80 },
  { prop: 'name', label: '角色名称', width: 140 },
  { prop: 'code', label: '角色编码', width: 140 },
  { prop: 'description', label: '描述', minWidth: 240, showOverflowTooltip: true },
  { prop: 'status', label: '状态', width: 90, slot: true },
  { prop: 'menuIds', label: '已授权', width: 100, slot: true },
  { prop: 'createdAt', label: '创建时间', width: 140 },
  { prop: 'actions', label: '操作', width: 260, fixed: 'right', slot: true },
]

// ===================== 搜索表单 =====================
const searchColumns: FormSchema[] = [
  {
    prop: 'keyword',
    label: '关键词',
    component: 'input',
    defaultValue: '',
    componentProps: { placeholder: '角色名称 / 编码', clearable: true, style: { width: '220px' } },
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
const fetchList = (params: ProRecord, options?: { force?: boolean }) =>
  getRoleList(params as unknown as RoleQuery, options)

// ===================== 新增 / 编辑弹窗 =====================
const formVisible = ref(false)
const formTitle = ref('')
const formSubmitting = ref(false)
const formRef = ref<InstanceType<typeof ProForm>>()
const form = reactive<Partial<RoleItem>>({
  name: '',
  code: '',
  description: '',
  status: 1,
})

const formSchema: FormSchema[] = [
  {
    prop: 'name',
    label: '角色名称',
    component: 'input',
    componentProps: { placeholder: '请输入角色名称' },
  },
  {
    prop: 'code',
    label: '角色编码',
    component: 'input',
    componentProps: { placeholder: '英文编码，如 editor' },
  },
  {
    prop: 'description',
    label: '描述',
    component: 'textarea',
    componentProps: { placeholder: '请输入角色描述', rows: 3, maxlength: 100, showWordLimit: true },
    span: 24,
  },
  {
    prop: 'status',
    label: '状态',
    component: 'switch',
    componentProps: { activeValue: 1, inactiveValue: 0 },
  },
]

const rules: FormRules = {
  name: [{ required: true, message: '请输入角色名称', trigger: 'blur' }],
  code: [
    { required: true, message: '请输入角色编码', trigger: 'blur' },
    {
      pattern: /^[a-zA-Z][a-zA-Z0-9_]*$/,
      message: '以字母开头，仅支持字母、数字、下划线',
      trigger: 'blur',
    },
  ],
}

const openAdd = () => {
  formTitle.value = '新增角色'
  Object.assign(form, { id: undefined, name: '', code: '', description: '', status: 1 })
  formVisible.value = true
  nextTick(() => formRef.value?.clearValidate())
}

const openEdit = (row: RoleItem) => {
  formTitle.value = '编辑角色'
  Object.assign(form, row)
  formVisible.value = true
  nextTick(() => formRef.value?.clearValidate())
}

const submitForm = async () => {
  const valid = await formRef.value?.validate()
  if (!valid) return
  if (form.id) {
    await updateRole(form.id, form)
    ElMessage.success('更新成功')
  } else {
    // 新角色显式带上默认授权节点（首页），避免创建后无任何可访问页面
    await createRole({ ...form, menuIds: DEFAULT_ROLE_MENU_IDS })
    ElMessage.success('新增成功')
  }
  formVisible.value = false
  tableRef.value?.reload()
}

const handleFormConfirm = async () => {
  formSubmitting.value = true
  try {
    await submitForm()
  } finally {
    formSubmitting.value = false
  }
}

// ===================== 详情弹窗 =====================
const detailVisible = ref(false)
const detailData = ref<Partial<RoleItem> | null>(null)

const detailColumns: ProDescriptionsColumn[] = [
  { prop: 'id', label: 'ID', span: 4 },
  ...formSchema.map((column) => ({
    ...column,
    slot: column.prop === 'status',
  })),
  { prop: 'createdAt', label: '创建时间', span: 4 },
]

const openDetail = (row: RoleItem) => {
  detailData.value = row
  detailVisible.value = true
}

// ===================== 分配权限弹窗 =====================
const assignVisible = ref(false)
const assignSubmitting = ref(false)
const assignRole = ref<RoleItem | null>(null)
const permissionTree = ref<MenuItem[]>([])
const treeRef = ref<{
  getCheckedKeys: () => Array<string | number>
  setChecked: (key: number, checked: boolean) => void
} | null>(null)

const openAssignPermission = async (row: RoleItem) => {
  assignRole.value = row
  assignVisible.value = true
  try {
    permissionTree.value = await getMenuTree()
  } catch {
    permissionTree.value = []
  }
  await nextTick()
  // 逐个 setChecked（而非 setCheckedKeys）：批量设置在级联模式下不会重算祖先节点的
  // 半选状态，逐个设置后父级才会正确呈现全选/半选
  const savedIds = row.menuIds ?? []
  savedIds.forEach((id) => treeRef.value?.setChecked(id, true))
}

const submitAssignPermission = async () => {
  if (!assignRole.value) return
  const menuIds = (treeRef.value?.getCheckedKeys() ?? []) as number[]
  await updateRole(assignRole.value.id, { menuIds })
  ElMessage.success('权限分配成功')
  assignVisible.value = false
  tableRef.value?.reload()
  // 若调整的是当前登录账号所属角色，同步刷新权限缓存（已渲染的按钮需重新进入页面才变化）
  await usePermissionStore().fetchPermissions(true)
}

const handleAssignConfirm = async () => {
  assignSubmitting.value = true
  try {
    await submitAssignPermission()
  } finally {
    assignSubmitting.value = false
  }
}

// ===================== 删除 =====================
const handleDelete = (row: RoleItem) => {
  ElMessageBox.confirm(`确定删除角色「${row.name}」吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      await deleteRole(row.id)
      ElMessage.success('删除成功')
      tableRef.value?.reload()
    })
    .catch(() => {})
}

const handleBatchDelete = () => {
  const rows = (tableRef.value?.getSelectedRows() ?? []) as unknown as RoleItem[]
  if (!rows.length) {
    ElMessage.warning('请先选择要删除的角色')
    return
  }
  ElMessageBox.confirm(`确定删除选中的 ${rows.length} 个角色吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      await Promise.all(rows.map((r) => deleteRole(r.id)))
      ElMessage.success('批量删除成功')
      tableRef.value?.reload()
    })
    .catch(() => {})
}
</script>

<template>
  <div class="role-manage">
    <h1 class="page-title">角色管理</h1>

    <el-card shadow="never">
      <ProTable
        ref="tableRef"
        :columns="columns"
        :request="fetchList"
        :search-columns="searchColumns"
        :init-query="{ pageSize: 10 }"
        row-key="id"
      >
        <template #toolbar>
          <el-button v-permission="'system:role:create'" type="primary" @click="openAdd"
            >+ 新增角色</el-button
          >
          <el-button v-permission="'system:role:delete'" type="danger" @click="handleBatchDelete"
            >批量删除</el-button
          >
        </template>

        <template #cell-menuIds="{ row }">
          <el-tag type="info" effect="plain"
            >{{ (row.menuIds as number[])?.length ?? 0 }} 项</el-tag
          >
        </template>

        <template #cell-status="{ row }">
          <el-tag :type="row.status === 1 ? 'success' : 'info'">
            {{ row.status === 1 ? '启用' : '禁用' }}
          </el-tag>
        </template>

        <template #cell-actions="{ row }">
          <el-button link type="primary" @click="openDetail(row as unknown as RoleItem)"
            >查看</el-button
          >
          <el-button
            v-permission="'system:role:assign'"
            link
            type="primary"
            @click="openAssignPermission(row as unknown as RoleItem)"
            >分配权限</el-button
          >
          <el-button
            v-permission="'system:role:update'"
            link
            type="primary"
            @click="openEdit(row as unknown as RoleItem)"
            >编辑</el-button
          >
          <el-button
            v-permission="'system:role:delete'"
            link
            type="danger"
            @click="handleDelete(row as unknown as RoleItem)"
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
        v-if="!form.id"
        type="info"
        :closable="false"
        show-icon
        class="assign-tip"
        title="新角色默认仅拥有「仪表盘」权限，保存后可在列表中用「分配权限」调整"
      />
      <ProForm
        ref="formRef"
        :schema="formSchema"
        :model-value="form"
        :rules="rules"
        label-width="80px"
      />
    </ProDialog>

    <ProDialog v-model="detailVisible" title="角色详情" width="560px" :hide-footer="true">
      <ProDescriptions v-if="detailData" :columns="detailColumns" :data="detailData" :column="4">
        <template #item-status="{ value }">
          <el-tag :type="value === 1 ? 'success' : 'info'">
            {{ value === 1 ? '启用' : '禁用' }}
          </el-tag>
        </template>
      </ProDescriptions>
    </ProDialog>

    <!-- 分配权限：菜单树勾选（含按钮权限），保存后按角色派发权限码 -->
    <ProDialog
      v-model="assignVisible"
      :title="`分配权限（${assignRole?.name ?? ''}）`"
      width="560px"
      :confirm-loading="assignSubmitting"
      @confirm="handleAssignConfirm"
    >
      <el-alert
        type="info"
        :closable="false"
        show-icon
        class="assign-tip"
        title="勾选父级会连带勾选其下全部子级（含按钮权限）；取消某个子级后父级自动变为半选"
      />
      <el-alert
        v-if="assignRole?.code === 'admin'"
        type="warning"
        :closable="false"
        show-icon
        class="assign-tip"
        title="超级管理员默认拥有全部权限，此处的勾选不影响其权限"
      />
      <el-tree
        ref="treeRef"
        :data="permissionTree"
        node-key="id"
        show-checkbox
        default-expand-all
        :props="{ label: 'title', children: 'children' }"
        class="perm-tree"
      />
    </ProDialog>
  </div>
</template>

<style scoped>
.assign-tip {
  margin-bottom: 12px;
}

.perm-tree {
  max-height: 380px;
  overflow: auto;
  padding: 4px 8px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
}
</style>
