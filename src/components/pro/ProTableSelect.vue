<script setup lang="ts">
import { ArrowDown, CircleClose, Search } from '@element-plus/icons-vue'

import AppLoadingOverlay from '@/components/AppLoadingOverlay.vue'
import type {
  ProOptionValue,
  ProRecord,
  ProRemoteQuery,
  ProSelectOption,
  ProTableColumn,
} from './types'

const props = withDefaults(
  defineProps<{
    modelValue?: ProOptionValue | ProOptionValue[]
    /** 远程请求：入参 { keyword, page, pageSize }，返回 { list, total } */
    request: (query: ProRemoteQuery) => Promise<{ list: ProRecord[]; total: number }>
    /** 表格列（复用 ProTableColumn，支持 slot 自定义单元格 #cell-<prop>） */
    columns: ProTableColumn[]
    /** 行数据主键字段 */
    rowKey?: string
    /** 用于展示已选文本的字段 */
    labelKey?: string
    multiple?: boolean
    placeholder?: string
    clearable?: boolean
    disabled?: boolean
    /** 每页条数 */
    pageSize?: number
    /** 搜索防抖毫秒数 */
    debounce?: number
    /** 下拉面板宽度 */
    popoverWidth?: number | string
    /** 回显选项：外部只有 value 时用它兜底展示 label */
    initialOptions?: ProSelectOption[]
  }>(),
  {
    modelValue: undefined,
    rowKey: 'id',
    labelKey: 'name',
    multiple: false,
    placeholder: '请选择',
    clearable: true,
    disabled: false,
    pageSize: 5,
    debounce: 300,
    popoverWidth: 520,
    initialOptions: () => [],
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: ProOptionValue | ProOptionValue[] | undefined): void
  (e: 'change', value: ProOptionValue | ProOptionValue[] | undefined): void
}>()

interface SelectedEntry {
  value: ProOptionValue
  label: string
}

// value -> label 缓存，用于回显与跨页保持
const labelCache = new Map<string, string>()

const visible = ref(false)
const loading = ref(false)
const list = ref<ProRecord[]>([])
const total = ref(0)
const page = ref(1)
const keyword = ref('')
const selected = ref<Map<string, SelectedEntry>>(new Map())
// 打开面板时的选中快照，取消时回滚
let snapshot: Map<string, SelectedEntry> = new Map()

const keyOfRow = (row: ProRecord) => String(row[props.rowKey])
const valueOfRow = (row: ProRecord) => row[props.rowKey] as ProOptionValue
const labelOfRow = (row: ProRecord) => String(row[props.labelKey] ?? valueOfRow(row))

const selectedList = computed(() => [...selected.value.values()])
const selectedKeys = computed(() => new Set(selected.value.keys()))
const isSelected = (row: ProRecord) => selectedKeys.value.has(keyOfRow(row))
const displayText = computed(() => selectedList.value.map((item) => item.label).join('、'))
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / props.pageSize)))

// 外部 value 变化（含初始值）时同步选中项
watch(
  () => props.modelValue,
  (val) => {
    const values = Array.isArray(val) ? val : val === undefined ? [] : [val]
    const next = new Map<string, SelectedEntry>()
    values.forEach((item) => {
      const key = String(item)
      next.set(key, { value: item, label: labelCache.get(key) ?? key })
    })
    selected.value = next
  },
  { immediate: true },
)

props.initialOptions.forEach((opt) => labelCache.set(String(opt.value), opt.label))

const emitValue = () => {
  const values = selectedList.value.map((item) => item.value)
  const payload = props.multiple ? values : values[0]
  emit('update:modelValue', payload)
  emit('change', payload)
}

// 已经选中的值拿到真实 label 后替换兜底文本
const resolveLabels = (rows: ProRecord[]) => {
  if (!selected.value.size) return
  const next = new Map(selected.value)
  let changed = false
  rows.forEach((row) => {
    const key = keyOfRow(row)
    const entry = next.get(key)
    if (entry && entry.label === key) {
      const label = labelOfRow(row)
      labelCache.set(key, label)
      next.set(key, { value: entry.value, label })
      changed = true
    }
  })
  if (changed) selected.value = next
}

const fetchList = async () => {
  loading.value = true
  try {
    const res = await props.request({
      keyword: keyword.value,
      page: page.value,
      pageSize: props.pageSize,
    })
    list.value = res.list
    total.value = res.total
    resolveLabels(res.list)
  } catch {
    // 错误已由 request 拦截器统一提示
    list.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

let debounceTimer: ReturnType<typeof setTimeout> | undefined

const handleSearch = () => {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    page.value = 1
    fetchList()
  }, props.debounce)
}

const prevPage = () => {
  if (page.value <= 1) return
  page.value -= 1
  fetchList()
}

const nextPage = () => {
  if (page.value >= totalPages.value) return
  page.value += 1
  fetchList()
}

const toggleRow = (row: ProRecord, checked: boolean) => {
  const key = keyOfRow(row)
  const next = new Map(selected.value)
  if (checked) {
    const label = labelOfRow(row)
    labelCache.set(key, label)
    next.set(key, { value: valueOfRow(row), label })
  } else {
    next.delete(key)
  }
  selected.value = next
}

const removeSelected = (key: string) => {
  const next = new Map(selected.value)
  next.delete(key)
  selected.value = next
  emitValue()
}

const handleRowClick = (row: ProRecord) => {
  if (props.multiple) {
    toggleRow(row, !isSelected(row))
    return
  }
  // 单选：点击行即确认并关闭
  const key = keyOfRow(row)
  const label = labelOfRow(row)
  labelCache.set(key, label)
  selected.value = new Map([[key, { value: valueOfRow(row), label }]])
  emitValue()
  visible.value = false
}

const handleCheckboxClick = (row: ProRecord) => {
  toggleRow(row, !isSelected(row))
}

const handleClear = () => {
  selected.value = new Map()
  emitValue()
}

const handleCancel = () => {
  selected.value = new Map(snapshot)
  visible.value = false
}

const handleConfirm = () => {
  emitValue()
  visible.value = false
}

const handleOpen = () => {
  snapshot = new Map(selected.value)
  keyword.value = ''
  page.value = 1
  fetchList()
}

watch(visible, (val) => {
  if (val) handleOpen()
})

const rowClassName = ({ row }: { row: ProRecord }) => (isSelected(row) ? 'is-selected-row' : '')

defineExpose({ reload: fetchList, selected: selectedList })
</script>

<template>
  <div class="pro-table-select">
    <el-popover
      v-model:visible="visible"
      trigger="click"
      placement="bottom-start"
      :width="popoverWidth"
      :disabled="disabled"
      :show-arrow="false"
      :teleported="true"
      popper-class="pro-table-select__popper"
    >
      <template #reference>
        <div
          class="pro-table-select__trigger"
          :class="{ 'is-active': visible, 'is-disabled': disabled }"
        >
          <div class="pro-table-select__value">
            <template v-if="multiple">
              <el-tag
                v-for="item in selectedList"
                :key="String(item.value)"
                size="small"
                closable
                @close.stop="removeSelected(String(item.value))"
                @click.stop
                >{{ item.label }}</el-tag
              >
              <span v-if="!selectedList.length" class="pro-table-select__placeholder">{{
                placeholder
              }}</span>
            </template>
            <span v-else-if="selectedList.length" class="pro-table-select__text">{{
              displayText
            }}</span>
            <span v-else class="pro-table-select__placeholder">{{ placeholder }}</span>
          </div>

          <span class="pro-table-select__suffix">
            <el-icon
              v-if="clearable && selectedList.length && !disabled"
              class="pro-table-select__clear"
              @click.stop="handleClear"
            >
              <CircleClose />
            </el-icon>
            <el-icon class="pro-table-select__arrow"><ArrowDown /></el-icon>
          </span>
        </div>
      </template>

      <div class="pro-table-select__panel">
        <el-input
          v-model="keyword"
          placeholder="输入关键词搜索"
          clearable
          :prefix-icon="Search"
          @input="handleSearch"
          @clear="handleSearch"
        />

        <div class="pro-table-select__table">
          <el-table
            :data="list"
            :row-key="rowKey"
            :max-height="240"
            size="small"
            border
            :row-class-name="rowClassName"
            @row-click="handleRowClick"
          >
            <!-- 多选列：勾选状态由组件自己维护，跨页保持 -->
            <el-table-column v-if="multiple" width="42" align="center">
              <template #default="{ row }">
                <el-checkbox :model-value="isSelected(row)" @click.stop="handleCheckboxClick(row)" />
              </template>
            </el-table-column>

            <el-table-column
              v-for="col in columns"
              :key="String(col.prop ?? col.label ?? '')"
              :type="col.type"
              :index="col.index"
              :prop="col.prop"
              :label="col.label"
              :width="col.width"
              :min-width="col.minWidth"
              :align="col.align"
              :header-align="col.headerAlign"
              :show-overflow-tooltip="col.showOverflowTooltip"
            >
              <template v-if="col.slot" #default="{ row }">
                <slot :name="`cell-${col.prop}`" :row="row" />
              </template>
              <template v-else-if="col.formatter" #default="{ row }">
                {{ col.formatter(row) }}
              </template>
            </el-table-column>

            <template #empty>
              <el-empty description="暂无数据" :image-size="60" />
            </template>
          </el-table>

          <AppLoadingOverlay :visible="loading" :size="36" />
        </div>

        <div class="pro-table-select__pager">
          <span>共 {{ total }} 条</span>
          <div class="pro-table-select__pager-actions">
            <el-button size="small" :disabled="page <= 1" @click="prevPage">上一页</el-button>
            <span>{{ page }} / {{ totalPages }}</span>
            <el-button size="small" :disabled="page >= totalPages" @click="nextPage"
              >下一页</el-button
            >
          </div>
        </div>

        <div v-if="multiple" class="pro-table-select__footer">
          <span class="pro-table-select__count">已选 {{ selectedList.length }} 项</span>
          <div>
            <el-button size="small" @click="handleCancel">取消</el-button>
            <el-button size="small" type="primary" @click="handleConfirm">确定</el-button>
          </div>
        </div>
      </div>
    </el-popover>
  </div>
</template>

<style scoped>
.pro-table-select {
  width: 100%;
}

.pro-table-select__trigger {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  padding: 0 30px 0 11px;
  border: 1px solid var(--el-border-color);
  border-radius: var(--el-border-radius-base);
  background: var(--el-fill-color-blank);
  cursor: pointer;
  transition: border-color 0.2s;
}

.pro-table-select__trigger:hover {
  border-color: var(--el-border-color-hover);
}

.pro-table-select__trigger.is-active {
  border-color: var(--el-color-primary);
}

.pro-table-select__trigger.is-disabled {
  background: var(--el-disabled-bg-color);
  border-color: var(--el-disabled-border-color);
  cursor: not-allowed;
}

.pro-table-select__value {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: 4px;
  align-items: center;
  min-width: 0;
  padding: 3px 0;
}

.pro-table-select__placeholder {
  font-size: var(--el-font-size-base);
  color: var(--el-text-color-placeholder);
}

.pro-table-select__text {
  overflow: hidden;
  font-size: var(--el-font-size-base);
  color: var(--el-text-color-regular);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pro-table-select__suffix {
  position: absolute;
  top: 50%;
  right: 8px;
  display: flex;
  align-items: center;
  gap: 4px;
  color: var(--el-text-color-placeholder);
  transform: translateY(-50%);
}

.pro-table-select__clear:hover {
  color: var(--el-text-color-secondary);
}

.pro-table-select__panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.pro-table-select__table {
  position: relative;
}

.pro-table-select__pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.pro-table-select__pager-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.pro-table-select__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 8px;
  border-top: 1px solid var(--el-border-color-lighter);
}

.pro-table-select__count {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.pro-table-select__panel :deep(.el-table .is-selected-row) {
  background: var(--el-color-primary-light-9);
}

.pro-table-select__panel :deep(.el-table .is-selected-row td) {
  background: var(--el-color-primary-light-9);
}
</style>
