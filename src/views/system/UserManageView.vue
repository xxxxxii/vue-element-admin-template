<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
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
import { createUser, deleteUser, getUserList, updateUser } from '@/api/user'
import { getAllRoles } from '@/api/role'
import type { PageQuery, UserItem } from '@/api/types'

// ===================== 角色下拉（从角色管理取启用角色） =====================
const roleOptions = ref<Array<{ label: string; value: string }>>([])

const loadRoleOptions = async () => {
  try {
    const roles = await getAllRoles()
    roleOptions.value = roles.map((r) => ({ label: r.name, value: r.name }))
  } catch {
    // 角色加载失败时保留空下拉，不影响用户列表展示
  }
}

onMounted(loadRoleOptions)

const statusOptions = [
  { label: '启用', value: 1 },
  { label: '禁用', value: 0 },
]

// ===================== 表格列 =====================
const columns: ProTableColumn[] = [
  { type: 'selection', width: 55 },
  { prop: 'id', label: 'ID', width: 80 },
  { prop: 'name', label: '姓名', width: 120 },
  { prop: 'email', label: '邮箱', minWidth: 200, showOverflowTooltip: true },
  { prop: 'roles', label: '角色', minWidth: 200, slot: true },
  { prop: 'status', label: '状态', width: 90, slot: true },
  { prop: 'createdAt', label: '创建时间', width: 140 },
  { prop: 'actions', label: '操作', width: 300, fixed: 'right', slot: true },
]

// ===================== 搜索表单 =====================
const searchColumns = computed<FormSchema[]>(() => [
  {
    prop: 'keyword',
    label: '关键词',
    component: 'input',
    defaultValue: '',
    componentProps: { placeholder: '姓名 / 邮箱', clearable: true, style: { width: '200px' } },
  },
  {
    prop: 'role',
    label: '角色',
    component: 'select',
    defaultValue: '',
    componentProps: { placeholder: '全部', clearable: true, style: { width: '140px' } },
    options: roleOptions.value,
  },
  {
    prop: 'status',
    label: '状态',
    component: 'select',
    defaultValue: '',
    componentProps: { placeholder: '全部', clearable: true, style: { width: '120px' } },
    options: statusOptions,
  },
])

const tableRef = ref<InstanceType<typeof ProTable>>()
const fetchList = (params: ProRecord, options?: { force?: boolean }) =>
  getUserList(params as unknown as PageQuery, options)

// ===================== 新增 / 编辑弹窗 =====================
const formVisible = ref(false)
const formTitle = ref('')
const formSubmitting = ref(false)
const formRef = ref<InstanceType<typeof ProForm>>()
const form = reactive<Partial<UserItem>>({
  name: '',
  email: '',
  roles: [],
  status: 1,
})

const formSchema = computed<FormSchema[]>(() => [
  {
    prop: 'name',
    label: '姓名',
    component: 'input',
    componentProps: { placeholder: '请输入姓名' },
    span: 24,
  },
  {
    prop: 'email',
    label: '邮箱',
    component: 'input',
    componentProps: { placeholder: '请输入邮箱' },
    span: 24,
  },
  {
    prop: 'roles',
    label: '角色',
    component: 'select',
    componentProps: {
      placeholder: '请选择角色（可多选）',
      multiple: true,
      collapseTags: true,
      collapseTagsTooltip: true,
    },
    options: roleOptions.value,
    span: 24,
  },
  {
    prop: 'status',
    label: '状态',
    component: 'switch',
    componentProps: { activeValue: 1, inactiveValue: 0 },
    span: 12,
  },
])

const rules: FormRules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式不正确', trigger: 'blur' },
  ],
  roles: [
    {
      required: true,
      type: 'array',
      min: 1,
      message: '请至少选择一个角色',
      trigger: 'change',
    },
  ],
}

const openAdd = () => {
  formTitle.value = '新增用户'
  Object.assign(form, {
    id: undefined,
    name: '',
    email: '',
    roles: [],
    status: 1,
  })
  formVisible.value = true
  nextTick(() => formRef.value?.clearValidate())
}

const openEdit = (row: UserItem) => {
  formTitle.value = '编辑用户'
  Object.assign(form, row)
  formVisible.value = true
  nextTick(() => formRef.value?.clearValidate())
}

const submitForm = async () => {
  const valid = await formRef.value?.validate()
  if (!valid) return
  if (form.id) {
    await updateUser(form.id, form)
    ElMessage.success('更新成功')
  } else {
    await createUser(form)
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
const detailData = ref<Partial<UserItem> | null>(null)

const detailColumns = computed<ProDescriptionsColumn[]>(() => [
  { prop: 'id', label: 'ID', span: 4 },
  ...formSchema.value.map((column) => ({
    ...column,
    slot: column.prop === 'roles' || column.prop === 'status',
  })),
  { prop: 'createdAt', label: '创建时间', span: 2 },
])

const openDetail = (row: UserItem) => {
  detailData.value = row
  detailVisible.value = true
}

// ===================== 分配角色弹窗 =====================
const assignVisible = ref(false)
const assignSubmitting = ref(false)
const assignTarget = ref<UserItem | null>(null)
const assignRef = ref<InstanceType<typeof ProForm>>()
const assignModel = reactive<{ roles: string[] }>({ roles: [] })

const assignSchema = computed<FormSchema[]>(() => [
  {
    prop: 'roles',
    label: '角色',
    component: 'checkbox',
    options: roleOptions.value,
    span: 24,
  },
])

const assignRules: FormRules = {
  roles: [
    {
      required: true,
      type: 'array',
      min: 1,
      message: '请至少选择一个角色',
      trigger: 'change',
    },
  ],
}

const openAssign = (row: UserItem) => {
  assignTarget.value = row
  assignModel.roles = [...row.roles]
  assignVisible.value = true
  nextTick(() => assignRef.value?.clearValidate())
}

const submitAssign = async () => {
  const valid = await assignRef.value?.validate()
  if (!valid || !assignTarget.value) return
  await updateUser(assignTarget.value.id, { roles: [...assignModel.roles] })
  ElMessage.success('角色分配成功')
  assignVisible.value = false
  tableRef.value?.reload()
}

const handleAssignConfirm = async () => {
  assignSubmitting.value = true
  try {
    await submitAssign()
  } finally {
    assignSubmitting.value = false
  }
}

// ===================== 删除 =====================
const handleDelete = (row: UserItem) => {
  ElMessageBox.confirm(`确定删除用户「${row.name}」吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      await deleteUser(row.id)
      ElMessage.success('删除成功')
      tableRef.value?.reload()
    })
    .catch(() => {})
}

const handleBatchDelete = () => {
  const rows = (tableRef.value?.getSelectedRows() ?? []) as unknown as UserItem[]
  if (!rows.length) {
    ElMessage.warning('请先选择要删除的用户')
    return
  }
  ElMessageBox.confirm(`确定删除选中的 ${rows.length} 个用户吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      await Promise.all(rows.map((r) => deleteUser(r.id)))
      ElMessage.success('批量删除成功')
      tableRef.value?.reload()
    })
    .catch(() => {})
}
</script>

<template>
  <div class="user-manage">
    <h1 class="page-title">用户管理</h1>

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
          <el-button v-permission="'system:user:create'" type="primary" @click="openAdd"
            >+ 新增用户</el-button
          >
          <el-button v-permission="'system:user:delete'" type="danger" @click="handleBatchDelete"
            >批量删除</el-button
          >
        </template>

        <template #cell-roles="{ row }">
          <el-tag
            v-for="role in row.roles as string[]"
            :key="role"
            class="role-tag"
            type="info"
            effect="plain"
            >{{ role }}</el-tag
          >
          <span v-if="!(row.roles as string[])?.length" class="role-empty">未分配</span>
        </template>

        <template #cell-status="{ row }">
          <el-tag :type="row.status === 1 ? 'success' : 'info'">
            {{ row.status === 1 ? '启用' : '禁用' }}
          </el-tag>
        </template>

        <template #cell-actions="{ row }">
          <el-button link type="primary" @click="openDetail(row as unknown as UserItem)"
            >查看</el-button
          >
          <el-button
            v-permission="'system:user:update'"
            link
            type="primary"
            @click="openEdit(row as unknown as UserItem)"
            >编辑</el-button
          >
          <el-button
            v-permission="'system:user:assign'"
            link
            type="primary"
            @click="openAssign(row as unknown as UserItem)"
            >分配角色</el-button
          >
          <el-button
            v-permission="'system:user:delete'"
            link
            type="danger"
            @click="handleDelete(row as unknown as UserItem)"
            >删除</el-button
          >
        </template>
      </ProTable>
    </el-card>

    <ProDialog
      v-model="formVisible"
      :title="formTitle"
      width="520px"
      :confirm-loading="formSubmitting"
      @confirm="handleFormConfirm"
    >
      <ProForm
        ref="formRef"
        :schema="formSchema"
        :model-value="form"
        :rules="rules"
        label-width="70px"
      />
    </ProDialog>

    <ProDialog v-model="detailVisible" title="用户详情" width="560px" :hide-footer="true">
      <ProDescriptions v-if="detailData" :columns="detailColumns" :data="detailData" :column="4">
        <template #item-roles="{ value }">
          <el-tag
            v-for="role in value as string[]"
            :key="role"
            class="role-tag"
            type="info"
            effect="plain"
            >{{ role }}</el-tag
          >
        </template>
        <template #item-status="{ value }">
          <el-tag :type="value === 1 ? 'success' : 'info'">
            {{ value === 1 ? '启用' : '禁用' }}
          </el-tag>
        </template>
      </ProDescriptions>
    </ProDialog>

    <!-- 分配角色：勾选一个或多个角色 -->
    <ProDialog
      v-model="assignVisible"
      :title="`分配角色（${assignTarget?.name ?? ''}）`"
      width="480px"
      :confirm-loading="assignSubmitting"
      @confirm="handleAssignConfirm"
    >
      <ProForm
        ref="assignRef"
        :schema="assignSchema"
        :model-value="assignModel"
        :rules="assignRules"
        label-width="70px"
      />
    </ProDialog>
  </div>
</template>

<style scoped>
.role-tag {
  margin-right: 6px;
}

.role-empty {
  color: var(--el-text-color-placeholder);
}
</style>
