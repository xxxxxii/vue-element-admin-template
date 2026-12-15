<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'

import { createUser, deleteUser, getUserList, updateUser } from '@/api/user'
import AppLoadingOverlay from '@/components/AppLoadingOverlay.vue'
import type { UserItem } from '@/api/types'

const loading = ref(false)
const list = ref<UserItem[]>([])
const total = ref(0)

const query = reactive({ page: 1, pageSize: 10, keyword: '' })

const fetchList = async () => {
  loading.value = true
  try {
    const res = await getUserList({ ...query })
    list.value = res.list
    total.value = res.total
  } catch {
    // 错误已在 request 拦截器统一提示，这里仅清空数据防止未处理的 Promise 拒绝
    list.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  query.page = 1
  fetchList()
}
const handleReset = () => {
  query.keyword = ''
  query.page = 1
  fetchList()
}
const handleSizeChange = (size: number) => {
  query.pageSize = size
  query.page = 1
  fetchList()
}
const handleCurrentChange = (page: number) => {
  query.page = page
  fetchList()
}

// 新增 / 编辑弹窗
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formRef = ref<FormInstance>()
const form = reactive<Partial<UserItem>>({ name: '', email: '', roles: ['访客'], status: 1 })

const rules: FormRules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式不正确', trigger: 'blur' },
  ],
}

const openAdd = () => {
  dialogTitle.value = '新增用户'
  Object.assign(form, { id: undefined, name: '', email: '', roles: ['访客'], status: 1 })
  dialogVisible.value = true
}

const openEdit = (row: UserItem) => {
  dialogTitle.value = '编辑用户'
  Object.assign(form, row)
  dialogVisible.value = true
}

const submitForm = async () => {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    if (form.id) {
      await updateUser(form.id, form)
      ElMessage.success('更新成功')
    } else {
      await createUser(form)
      ElMessage.success('新增成功')
    }
    dialogVisible.value = false
    fetchList()
  })
}

const handleDelete = (row: UserItem) => {
  ElMessageBox.confirm(`确定删除用户「${row.name}」吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      await deleteUser(row.id)
      ElMessage.success('删除成功')
      fetchList()
    })
    .catch(() => {})
}

onMounted(fetchList)
</script>

<template>
  <div class="api-demo">
    <h1 class="page-title">接口示例 · 用户管理</h1>

    <el-card shadow="never">
      <!-- 搜索区 -->
      <div class="toolbar">
        <el-input
          v-model="query.keyword"
          placeholder="搜索姓名 / 邮箱"
          clearable
          style="width: 240px"
          @keyup.enter="handleSearch"
        />
        <el-button type="primary" @click="handleSearch">搜索</el-button>
        <el-button @click="handleReset">重置</el-button>
        <div class="toolbar-right">
          <el-button type="primary" @click="openAdd">+ 新增用户</el-button>
        </div>
      </div>

      <!-- 表格 -->
      <div class="table-wrap">
        <el-table :data="list" border stripe style="width: 100%">
          <el-table-column prop="id" label="ID" width="80" />
          <el-table-column prop="name" label="姓名" width="120" />
          <el-table-column prop="email" label="邮箱" />
          <el-table-column label="角色" width="180">
            <template #default="{ row }">
              <el-tag
                v-for="role in (row.roles as string[])"
                :key="role"
                style="margin-right: 6px"
                type="info"
                effect="plain"
                >{{ role }}</el-tag
              >
            </template>
          </el-table-column>
          <el-table-column label="状态" width="100">
            <template #default="{ row }">
              <el-tag :type="row.status === 1 ? 'success' : 'info'">
                {{ row.status === 1 ? '启用' : '禁用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="createdAt" label="创建时间" width="140" />
          <el-table-column label="操作" width="180" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="openEdit(row as UserItem)">编辑</el-button>
              <el-button link type="danger" @click="handleDelete(row as UserItem)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>

        <AppLoadingOverlay :visible="loading" />
      </div>

      <!-- 分页 -->
      <div class="pagination">
        <el-pagination
          v-model:current-page="query.page"
          v-model:page-size="query.pageSize"
          :page-sizes="[10, 20, 50]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 新增/编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="480px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="姓名" prop="name">
          <el-input v-model="form.name" placeholder="请输入姓名" />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="form.email" placeholder="请输入邮箱" />
        </el-form-item>
        <el-form-item label="角色" prop="roles">
          <el-select v-model="form.roles" multiple collapse-tags style="width: 100%">
            <el-option label="管理员" value="管理员" />
            <el-option label="编辑" value="编辑" />
            <el-option label="访客" value="访客" />
            <el-option label="审计员" value="审计员" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-switch v-model="form.status" :active-value="1" :inactive-value="0" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitForm">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
  padding: 14px 16px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--app-radius);
  background-color: var(--el-fill-color-lighter);
}

.toolbar-right {
  margin-left: auto;
}

.table-wrap {
  position: relative;
}

.pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
</style>
