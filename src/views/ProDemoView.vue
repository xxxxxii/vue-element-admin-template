<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import type { FormRules } from "element-plus";

import ProTable from "@/components/pro/ProTable.vue";
import ProForm from "@/components/pro/ProForm.vue";
import ProDialog from "@/components/pro/ProDialog.vue";
import ProDescriptions from "@/components/pro/ProDescriptions.vue";
import ProRemoteSelect from "@/components/pro/ProRemoteSelect.vue";
import ProTableSelect from "@/components/pro/ProTableSelect.vue";
import AppSpinner from "@/components/AppSpinner.vue";
import type {
  FormSchema,
  ProOptionValue,
  ProRecord,
  ProRemoteQuery,
  ProRemoteResult,
  ProSelectOption,
  ProTableColumn,
  ProDescriptionsColumn,
} from "@/components/pro/types";
import { createUser, deleteUser, getUserList, updateUser } from "@/api/user";
import type { PageQuery, UserItem } from "@/api/types";

// ===================== 表格列 =====================
const columns: ProTableColumn[] = [
  { type: "selection", width: 55 },
  { prop: "id", label: "ID", width: 80 },
  { prop: "name", label: "姓名", width: 120 },
  { prop: "email", label: "邮箱", minWidth: 180, showOverflowTooltip: true },
  { prop: "roles", label: "角色", width: 160, slot: true },
  { prop: "status", label: "状态", width: 90, slot: true },
  { prop: "createdAt", label: "创建时间", width: 160 },
  { prop: "actions", label: "操作", width: 220, fixed: "right", slot: true },
];

// ===================== 搜索表单 =====================
const roleOptions = [
  { label: "管理员", value: "管理员" },
  { label: "编辑", value: "编辑" },
  { label: "访客", value: "访客" },
];

const searchColumns: FormSchema[] = [
  {
    prop: "keyword",
    label: "关键词",
    component: "input",
    defaultValue: "",
    componentProps: { placeholder: "姓名 / 邮箱", clearable: true },
  },
  {
    prop: "role",
    label: "角色",
    component: "select",
    defaultValue: "",
    componentProps: { placeholder: "全部", clearable: true },
    options: roleOptions,
  },
];

// ===================== 表单折叠 =====================
const collapseFormRef = ref<InstanceType<typeof ProForm>>();
const collapseForm = reactive<ProRecord>({
  keyword: "",
  role: "",
  status: "",
  department: "",
  date: [],
  start: null,
  end: null,
  createdAt: "",
});

const departmentOptions = [
  { label: "技术部", value: "技术部" },
  { label: "产品部", value: "产品部" },
  { label: "运营部", value: "运营部" },
];

const collapseStatusOptions = [
  { label: "启用", value: 1 },
  { label: "禁用", value: 0 },
];

const basicRoleOptions = ref([...roleOptions]);
const basicForm = reactive<ProRecord>({
  name: "",
  email: "",
  roles: ["访客"],
  status: 1,
});
const adaptiveForm = reactive<ProRecord>({
  name: "",
  email: "",
  roles: ["访客"],
  status: 1,
});

const collapseFormSchema: FormSchema[] = [
  {
    prop: "keyword",
    label: "关键词",
    component: "input",
    componentProps: { placeholder: "姓名 / 邮箱", clearable: true, span: 6 },
  },
  {
    prop: "role",
    label: "角色",
    component: "select",
    componentProps: { placeholder: "全部", clearable: true, span: 6 },
    options: roleOptions,
  },
  {
    prop: "user",
    label: "发起人",
    component: "input",
    // componentProps: { placeholder: "全部", clearable: true, span: 6 },
  },
  {
    prop: "status",
    label: "状态",
    component: "select",
    componentProps: { placeholder: "全部", clearable: true, span: 6 },
    options: collapseStatusOptions,
  },
  {
    prop: "department",
    label: "部门",
    component: "select",
    componentProps: { placeholder: "全部", clearable: true, span: 6 },
    options: departmentOptions,
  },
  {
    prop: "date",
    label: "查询时间",
    component: "date-picker",
    componentProps: {
      type: "daterange",
      clearable: true,
      span: 6,
      rangeSeparator: "至",
      startPlaceholder: "开始日期",
      endPlaceholder: "结束日期",
      format: "YYYY-MM-DD",
      valueFormat: "YYYY-MM-DD",
      style: { width: "100%" },
    },
  },
  {
    prop: "start",
    label: "（rangeKey）",
    rangeKey: ["start", "end"],
    component: "date-picker",
    componentProps: {
      clearable: true,
      span: 6,
      rangeSeparator: "至",
      startPlaceholder: "开始日期",
      endPlaceholder: "结束日期",
      format: "YYYY-MM-DD",
      valueFormat: "YYYY-MM-DD",
      style: { width: "100%" },
    },
  },
  {
    prop: "createdAt",
    label: "创建时间",
    component: "date-picker",
    componentProps: {
      type: "date",
      placeholder: "选择日期",
      span: 6,
      clearable: true,
      style: { width: "160px" },
    },
  },
];

const collapseFormSchema2 = computed<FormSchema[]>(() => [
  {
    prop: "name",
    label: "姓名",
    component: "input",
    componentProps: { placeholder: "请输入姓名" },
  },
  {
    prop: "email",
    label: "邮箱",
    component: "input",
    componentProps: { placeholder: "请输入邮箱" },
  },
  {
    prop: "roles",
    label: "角色",
    component: "select",
    componentProps: {
      placeholder: "请选择角色（可多选）",
      multiple: true,
      collapseTags: true,
      collapseTagsTooltip: true,
    },
    options: basicRoleOptions.value,
  },
  {
    prop: "status",
    label: "状态",
    component: "switch",
    componentProps: { activeValue: 1, inactiveValue: 0 },
  },
]);

const addBasicRoleOption = () => {
  const index = basicRoleOptions.value.length - roleOptions.length + 1;
  const value = `dynamic-role-${index}`;
  basicRoleOptions.value = [...basicRoleOptions.value, { label: `动态角色 ${index}`, value }];
};

const rules2: FormRules = {
  name: [{ required: true, message: "请输入姓名", trigger: "blur" }],
  email: [
    { required: true, message: "请输入邮箱", trigger: "blur" },
    { type: "email", message: "邮箱格式不正确", trigger: "blur" },
  ],
  roles: [
    {
      required: true,
      type: "array",
      min: 1,
      message: "请至少选择一个角色",
      trigger: "change",
    },
  ],
};

const handleCollapseSearch = () => {
  console.log(collapseForm, "表单数据");
  ElMessage.success("已应用搜索条件");
};

const handleCollapseReset = () => {
  collapseFormRef.value?.resetFields();
};

const tableRef = ref<InstanceType<typeof ProTable>>();
// 入参含搜索字段，mock 已支持 keyword / role 过滤
const fetchList = (params: ProRecord, options?: { force?: boolean }) =>
  getUserList(params as unknown as PageQuery, options);

// ===================== 新增 / 编辑弹窗 =====================
const formVisible = ref(false);
const formTitle = ref("");
const formSubmitting = ref(false);
const formRef = ref<InstanceType<typeof ProForm>>();
const form = reactive<Partial<UserItem>>({
  name: "",
  email: "",
  roles: ["访客"],
  status: 1,
});

const formSchema: FormSchema[] = [
  {
    prop: "name",
    label: "姓名",
    component: "input",
    componentProps: { placeholder: "请输入姓名" },
    span: 24,
  },
  {
    prop: "email",
    label: "邮箱",
    component: "input",
    componentProps: { placeholder: "请输入邮箱" },
    span: 24,
  },
  {
    prop: "roles",
    label: "角色",
    component: "select",
    componentProps: {
      placeholder: "请选择角色（可多选）",
      multiple: true,
      collapseTags: true,
    },
    options: roleOptions,
    span: 12,
  },
  {
    prop: "status",
    label: "状态",
    component: "switch",
    componentProps: { activeValue: 1, inactiveValue: 0 },
    span: 12,
  },
];

const rules: FormRules = {
  name: [{ required: true, message: "请输入姓名", trigger: "blur" }],
  email: [
    { required: true, message: "请输入邮箱", trigger: "blur" },
    { type: "email", message: "邮箱格式不正确", trigger: "blur" },
  ],
};

const openAdd = () => {
  formTitle.value = "新增用户";
  Object.assign(form, { id: undefined, name: "", email: "", roles: ["访客"], status: 1 });
  formVisible.value = true;
  nextTick(() => formRef.value?.clearValidate());
};

const openEdit = (row: UserItem) => {
  formTitle.value = "编辑用户";
  Object.assign(form, row);
  formVisible.value = true;
  nextTick(() => formRef.value?.clearValidate());
};

const submitForm = async () => {
  const valid = await formRef.value?.validate();
  if (!valid) return;
  if (form.id) {
    await updateUser(form.id, form);
    ElMessage.success("更新成功");
  } else {
    await createUser(form);
    ElMessage.success("新增成功");
  }
  formVisible.value = false;
  tableRef.value?.reload();
};

const handleFormConfirm = async () => {
  formSubmitting.value = true;
  try {
    await submitForm();
  } finally {
    formSubmitting.value = false;
  }
};

// ===================== 详情弹窗 =====================
const detailVisible = ref(false);
const detailData = ref<Partial<UserItem> | null>(null);

const detailColumns: ProDescriptionsColumn[] = [
  { prop: "id", label: "ID", span: 4 },
  ...formSchema.map((column) => ({
    ...column,
    slot: column.prop === "roles" || column.prop === "status",
  })),
  { prop: "createdAt", label: "创建时间", span: 4 },
];

const openDetail = (row: UserItem) => {
  detailData.value = row;
  detailVisible.value = true;
};

// ===================== 删除 =====================
const handleDelete = (row: UserItem) => {
  ElMessageBox.confirm(`确定删除用户「${row.name}」吗？`, "提示", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
  })
    .then(async () => {
      await deleteUser(row.id);
      ElMessage.success("删除成功");
      tableRef.value?.reload();
    })
    .catch(() => {});
};

const handleBatchDelete = () => {
  const rows = (tableRef.value?.getSelectedRows() ?? []) as unknown as UserItem[];
  if (!rows.length) {
    ElMessage.warning("请先选择要删除的用户");
    return;
  }
  ElMessageBox.confirm(`确定删除选中的 ${rows.length} 个用户吗？`, "提示", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    type: "warning",
  })
    .then(async () => {
      await Promise.all(rows.map((r) => deleteUser(r.id)));
      ElMessage.success("批量删除成功");
      tableRef.value?.reload();
    })
    .catch(() => {});
};

// ===================== 远程搜索下拉 =====================
const remoteUserId = ref<ProOptionValue | undefined>(3);
const remoteUserIds = ref<ProOptionValue[]>([1, 5]);

const initialUserOptions: ProSelectOption[] = [
  { label: "张三（zhangsan@example.com）", value: 1 },
  { label: "王五（wangwu@example.com）", value: 3 },
  { label: "钱七（qianqi@example.com）", value: 5 },
];

const fetchUserOptions = async ({
  keyword,
  page,
  pageSize,
}: ProRemoteQuery): Promise<ProRemoteResult> => {
  const res = await getUserList({ page, pageSize, keyword });
  return {
    list: res.list.map((u) => ({ label: `${u.name}（${u.email}）`, value: u.id })),
    total: res.total,
  };
};

// ===================== 下拉表格选择 =====================
const tableUserId = ref<ProOptionValue | undefined>(5);
const tableUserIds = ref<ProOptionValue[]>([1, 4]);

const tableSelectColumns: ProTableColumn[] = [
  { prop: "id", label: "ID", width: 60 },
  { prop: "name", label: "姓名", width: 100 },
  { prop: "email", label: "邮箱", minWidth: 160, showOverflowTooltip: true },
];

const fetchUserTable = async (query: ProRemoteQuery) => {
  const name = typeof query.name === "string" ? query.name.trim() : "";
  const role = typeof query.role === "string" ? query.role : undefined;
  const res = await getUserList({
    page: query.page,
    pageSize: query.pageSize,
    keyword: name || query.keyword,
    role,
  });
  return { list: res.list as unknown as ProRecord[], total: res.total };
};

const initialUserRows: ProSelectOption[] = [
  { label: "张三", value: 1 },
  { label: "赵六", value: 4 },
  { label: "钱七", value: 5 },
];
</script>

<template>
  <div class="pro-demo">
    <h1 class="page-title">组件封装演示 · 用户管理</h1>

    <el-card shadow="never">
      <ProTable
        ref="tableRef"
        :columns="columns"
        :request="fetchList"
        :search-columns="searchColumns"
        :search-actions-inline="false"
        :init-query="{ pageSize: 10 }"
        row-key="id"
      >
        <template #loading>
          <div class="demo-table-loading">
            <AppSpinner :size="42" />
            <span>正在加载用户数据...</span>
          </div>
        </template>

        <template #toolbar>
          <el-button type="primary" @click="openAdd">+ 新增用户</el-button>
          <el-button type="danger" @click="handleBatchDelete">批量删除</el-button>
        </template>

        <!-- 角色列自定义渲染：多角色 -->
        <template #cell-roles="{ row }">
          <el-tag
            v-for="role in row.roles as string[]"
            :key="role"
            style="margin-right: 6px"
            type="info"
            effect="plain"
            >{{ role }}</el-tag
          >
        </template>

        <!-- 状态列自定义渲染 -->
        <template #cell-status="{ row }">
          <el-tag :type="row.status === 1 ? 'success' : 'info'">
            {{ row.status === 1 ? "启用" : "禁用" }}
          </el-tag>
        </template>

        <!-- 操作列自定义渲染 -->
        <template #cell-actions="{ row }">
          <el-button link type="primary" @click="openDetail(row as unknown as UserItem)"
            >查看</el-button
          >
          <el-button link type="primary" @click="openEdit(row as unknown as UserItem)"
            >编辑</el-button
          >
          <el-button link type="danger" @click="handleDelete(row as unknown as UserItem)"
            >删除</el-button
          >
        </template>
      </ProTable>
    </el-card>

    <!-- 新增 / 编辑弹窗：ProDialog + ProForm -->
    <ProDialog
      v-model="formVisible"
      :title="formTitle"
      width="520px"
      :inline="true"
      :confirm-loading="formSubmitting"
      @confirm="handleFormConfirm"
    >
      <!-- ProForm 直接修改传入对象字段，无需回写，故只绑定 model-value -->
      <ProForm
        ref="formRef"
        :schema="formSchema"
        :model-value="form"
        :rules="rules"
        label-width="70px"
      />
    </ProDialog>

    <!-- 详情弹窗：ProDialog + ProDescriptions -->
    <ProDialog v-model="detailVisible" title="用户详情" width="560px" :hide-footer="true">
      <ProDescriptions v-if="detailData" :columns="detailColumns" :data="detailData" :column="4">
        <template #item-roles="{ value }">
          <el-tag
            v-for="role in value as string[]"
            :key="role"
            style="margin-right: 6px"
            type="info"
            effect="plain"
            >{{ role }}</el-tag
          >
        </template>
        <template #item-status="{ value }">
          <el-tag :type="value === 1 ? 'success' : 'info'">
            {{ value === 1 ? "启用" : "禁用" }}
          </el-tag>
        </template>
      </ProDescriptions>
    </ProDialog>

    <!-- 表单 -->
    <el-card shadow="never" class="demo-card">
      <template #header>ProForm · 表单</template>
      <div class="demo-form-panel">
        <ProForm
          ref="collapseFormRef2"
          :schema="collapseFormSchema2"
          :model-value="basicForm"
          :rules="rules2"
          label-width="70px"
        />
      </div>
      <div class="demo-form-actions">
        <el-button type="primary" @click="handleCollapseSearch">提交</el-button>
        <el-button @click="addBasicRoleOption">新增下拉选项</el-button>
      </div>
      <div class="demo-tip">基础使用</div>
    </el-card>

    <!-- 表单折叠 -->
    <el-card shadow="never" class="demo-card">
      <template #header>ProForm · 表单折叠</template>
      <div class="demo-form-panel demo-form-panel--inline">
        <ProForm
          ref="collapseFormRef"
          :schema="collapseFormSchema"
          :model-value="collapseForm"
          :show-label="false"
          inline
          collapsible
        >
          <template #item-keyword="{ model }">
            <el-input
              :model-value="String(model.keyword ?? '')"
              placeholder="姓名 / 邮箱"
              clearable
              @update:model-value="model.keyword = $event"
            >
              <template #prepend>关键词</template>
            </el-input>
          </template>
          <template #item-user="{ model }">
            <ProTableSelect
              v-model="model.user"
              multiple
              :max-select-count="3"
              :collapse-tags="true"
              :request="fetchUserTable"
              :columns="tableSelectColumns"
              :initial-options="initialUserRows"
              :page-size="50"
              :table-max-height="360"
              popover-width="700"
              placeholder="选择用户（点击行即选中）"
            />
          </template>
        </ProForm>
        <div class="demo-form-actions">
          <el-button type="primary" @click="handleCollapseSearch">搜索</el-button>
          <el-button @click="handleCollapseReset">重置</el-button>
        </div>
      </div>
      <div class="demo-tip">
        {{ collapseForm }}
        字段超出一行时自动折叠，点击「展开」查看更多；折叠仅对内联表单生效。
      </div>
      <div class="demo-tip">
        普通绑定：{{ JSON.stringify(collapseForm.date) }}；rangeKey：{{
          JSON.stringify({ start: collapseForm.start, end: collapseForm.end })
        }}
      </div>

      <ProForm
        ref="collapseFormRef"
        :schema="collapseFormSchema2"
        :model-value="adaptiveForm"
        inline
      >
        <template #item-keyword="{ model }">
          <el-input
            :model-value="String(model.keyword ?? '')"
            placeholder="姓名 / 邮箱"
            clearable
            @update:model-value="model.keyword = $event"
          >
            <template #prepend>关键词</template>
          </el-input>
        </template>
      </ProForm>
      <div class="demo-tip">自适应宽度</div>
    </el-card>

    <!-- 远程搜索下拉 -->
    <el-card shadow="never" class="demo-card">
      <template #header>ProRemoteSelect · 远程搜索下拉</template>
      <div class="demo-row">
        <ProRemoteSelect
          v-model="remoteUserId"
          :request="fetchUserOptions"
          :initial-options="initialUserOptions"
          placeholder="搜索用户（姓名 / 邮箱）"
          style="width: 280px"
        />
        <ProRemoteSelect
          v-model="remoteUserIds"
          multiple
          collapse-tags
          clearable
          :request="fetchUserOptions"
          :initial-options="initialUserOptions"
          :page-size="5"
          placeholder="多选用户，可加载更多"
          style="width: 320px"
        />
      </div>
      <div class="demo-tip">
        单选值：{{ remoteUserId ?? "-" }} ｜ 多选值：{{ JSON.stringify(remoteUserIds) }}
      </div>
    </el-card>

    <!-- 下拉表格选择 -->
    <el-card shadow="never" class="demo-card">
      <template #header>ProTableSelect · 下拉表格选择</template>
      <div class="demo-row">
        <ProTableSelect
          v-model="tableUserId"
          :request="fetchUserTable"
          :columns="tableSelectColumns"
          :initial-options="initialUserRows"
          placeholder="选择用户（点击行即选中）"
          style="width: 280px"
        >
          <template #search="{ params, search, reset }">
            <el-input
              :model-value="String(params.name ?? '')"
              placeholder="姓名"
              clearable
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
              <el-option
                v-for="option in roleOptions"
                :key="option.value"
                :label="option.label"
                :value="option.value"
              />
            </el-select>
            <el-button type="primary" @click="search">查询</el-button>
            <el-button @click="reset">重置</el-button>
          </template>
        </ProTableSelect>
        <ProTableSelect
          v-model="tableUserIds"
          multiple
          collapse-tags
          :max-select-count="3"
          :request="fetchUserTable"
          :columns="tableSelectColumns"
          :initial-options="initialUserRows"
          :page-size="5"
          placeholder="多选用户（支持翻页跨页保留）"
          style="width: 320px"
        />
      </div>
      <div class="demo-tip">
        单选值：{{ tableUserId ?? "-" }} ｜ 多选值：{{ JSON.stringify(tableUserIds) }}
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.demo-card {
  margin-top: 20px;
}

.demo-table-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  color: var(--el-text-color-secondary);
}

.demo-row {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}

.demo-form-panel {
  padding: 14px 16px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--app-radius);
  background-color: var(--el-fill-color-lighter);
}

.demo-form-panel--inline {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 12px;
}

.demo-form-actions {
  display: flex;
  gap: 8px;
  margin-left: auto;
}

.demo-form-actions :deep(.el-button + .el-button) {
  margin-left: 0;
}

.demo-tip {
  margin-top: 12px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}
</style>
