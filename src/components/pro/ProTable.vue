<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Camera, Check, FullScreen, Rank, Refresh, Setting } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useFullscreen } from '@vueuse/core'
import { useRoute } from 'vue-router'
import AppLoadingOverlay from '@/components/AppLoadingOverlay.vue'
import ProForm from './ProForm.vue'
import type { FormSchema, ProRecord, ProTableColumn } from './types'

const props = withDefaults(
  defineProps<{
    columns: ProTableColumn[]
    /** 数据请求：入参为 { page, pageSize, ...搜索字段 }，返回 { list, total } */
    request: (params: ProRecord) => Promise<{ list: unknown[]; total: number }>
    /** 搜索表单 schema，不传则不渲染搜索区 */
    searchColumns?: FormSchema[]
    /** 搜索表单是否支持折叠 */
    searchCollapsible?: boolean
    /** 初始查询参数（含分页与搜索字段初始值） */
    initQuery?: ProRecord
    rowKey?: string
    pagination?: boolean
    pageSizes?: number[]
    /** 是否挂载后立即请求 */
    immediate?: boolean
    /** el-table 的其他属性透传 */
    tableProps?: Record<string, unknown>
    /** 工具栏标题 */
    title?: string
    /** 是否显示工具栏 */
    showToolbar?: boolean
    /** 工具栏内置：刷新 */
    showRefresh?: boolean
    /** 工具栏内置：密度 */
    showDensity?: boolean
    /** 工具栏内置：列设置 */
    showColumnSetting?: boolean
    /** 工具栏内置：表格截屏 */
    showScreenshot?: boolean
    /** 工具栏内置：全屏 */
    showFullscreen?: boolean
    /** 列设置持久化标识，默认使用当前路由地址 */
    columnSettingKey?: string
  }>(),
  {
    initQuery: () => ({}),
    rowKey: 'id',
    pagination: true,
    pageSizes: () => [10, 20, 50],
    immediate: true,
    tableProps: () => ({}),
    title: '',
    searchCollapsible: true,
    showToolbar: true,
    showRefresh: true,
    showDensity: true,
    showColumnSetting: true,
    showScreenshot: true,
    showFullscreen: true,
    columnSettingKey: '',
  },
)

const emit = defineEmits<{ (e: 'search', query: ProRecord): void }>()

const loading = ref(false)
const list = ref<ProRecord[]>([])
const total = ref(0)
const selectedRows = ref<ProRecord[]>([])

type TableSize = 'large' | 'default' | 'small'
type ColumnFixed = 'left' | 'right'

interface StoredColumnSetting {
  hidden?: string[]
  order?: string[]
  fixed?: Record<string, ColumnFixed>
  width?: Record<string, number>
  widthEnabled?: boolean
}

const DENSITY_OPTIONS: Array<{ label: string; value: TableSize }> = [
  { label: '宽松', value: 'large' },
  { label: '默认', value: 'default' },
  { label: '紧凑', value: 'small' },
]

const route = useRoute()
const tableContainerRef = ref<HTMLElement>()
const tableBodyRef = ref<HTMLElement>()
const {
  isFullscreen,
  toggle: toggleFullscreen,
  exit: exitFullscreen,
} = useFullscreen(tableContainerRef)

const tableSize = ref<TableSize>('default')
const columnDrawerVisible = ref(false)

/** 列的唯一标识：优先 prop，其次 label，最后 type */
const getColumnKey = (column: ProTableColumn) =>
  String(column.prop ?? column.label ?? column.type ?? '')

const getColumnLabel = (column: ProTableColumn) => {
  if (column.label) return column.label
  if (column.type === 'selection') return '多选'
  if (column.type === 'index') return '序号'
  return '未命名列'
}

const columnSettingStorageKey = computed(
  () => `pro-table-columns:${props.columnSettingKey || route.path}`,
)

const readColumnSetting = (): StoredColumnSetting => {
  try {
    const raw = localStorage.getItem(columnSettingStorageKey.value)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as StoredColumnSetting
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

const storedColumnSetting = readColumnSetting()
const hiddenColumnKeys = ref<string[]>(
  Array.isArray(storedColumnSetting.hidden) ? storedColumnSetting.hidden : [],
)
const columnOrder = ref<string[]>(
  Array.isArray(storedColumnSetting.order) ? storedColumnSetting.order : [],
)
const columnFixed = ref<Record<string, ColumnFixed>>(
  storedColumnSetting.fixed && typeof storedColumnSetting.fixed === 'object'
    ? storedColumnSetting.fixed
    : {},
)
const columnWidths = ref<Record<string, number>>(
  storedColumnSetting.width && typeof storedColumnSetting.width === 'object'
    ? storedColumnSetting.width
    : {},
)
const columnWidthEnabled = ref(
  typeof storedColumnSetting.widthEnabled === 'boolean'
    ? storedColumnSetting.widthEnabled
    : true,
)

// 列顺序：按用户拖拽后的顺序排列，新列自动追加到末尾
const orderedColumns = computed(() => {
  const orderMap = new Map(columnOrder.value.map((key, index) => [key, index]))
  return props.columns
    .map((column, index) => ({
      column,
      index,
      order: orderMap.get(getColumnKey(column)) ?? Number.MAX_SAFE_INTEGER,
    }))
    .sort((a, b) => a.order - b.order || a.index - b.index)
    .map((item) => item.column)
})

const visibleColumns = computed(() =>
  orderedColumns.value.filter(
    (column) => !hiddenColumnKeys.value.includes(getColumnKey(column)),
  ),
)

const hasBuiltinActions = computed(
  () =>
    props.showRefresh ||
    props.showDensity ||
    props.showColumnSetting ||
    props.showScreenshot ||
    props.showFullscreen,
)

const allColumnsVisible = computed(() => hiddenColumnKeys.value.length === 0)
const partiallyHidden = computed(
  () =>
    hiddenColumnKeys.value.length > 0 && hiddenColumnKeys.value.length < props.columns.length,
)

const setColumnVisible = (key: string, visible: boolean) => {
  if (visible) {
    hiddenColumnKeys.value = hiddenColumnKeys.value.filter((item) => item !== key)
    return
  }
  if (visibleColumns.value.length <= 1) return
  if (!hiddenColumnKeys.value.includes(key)) {
    hiddenColumnKeys.value = [...hiddenColumnKeys.value, key]
  }
}

const toggleAllColumns = (checked: string | number | boolean) => {
  hiddenColumnKeys.value = checked
    ? []
    : props.columns.slice(1).map((column) => getColumnKey(column))
}

const setColumnFixed = (key: string, value: string) => {
  const next = { ...columnFixed.value }
  if (value === 'left' || value === 'right') next[key] = value
  else delete next[key]
  columnFixed.value = next
}

const getColumnFixed = (column: ProTableColumn) =>
  columnFixed.value[getColumnKey(column)] ?? column.fixed

const getColumnWidth = (column: ProTableColumn) =>
  columnWidths.value[getColumnKey(column)] ?? column.width

const getSliderWidth = (column: ProTableColumn) => {
  const width = getColumnWidth(column)
  if (typeof width === 'number') return width
  if (typeof width === 'string') {
    const parsed = Number.parseInt(width, 10)
    if (!Number.isNaN(parsed)) return parsed
  }
  return 160
}

const hasCustomWidth = (column: ProTableColumn) =>
  columnWidths.value[getColumnKey(column)] !== undefined

const getWidthLabel = (column: ProTableColumn) => {
  if (!hasCustomWidth(column) && (column.width === undefined || column.width === '')) {
    return '自动'
  }
  return `${getSliderWidth(column)}px`
}

const setColumnWidth = (key: string, value: number | number[]) => {
  const width = Array.isArray(value) ? value[0] : value
  if (typeof width !== 'number' || Number.isNaN(width)) return
  columnWidths.value = { ...columnWidths.value, [key]: width }
}

const clearColumnWidth = (key: string) => {
  const next = { ...columnWidths.value }
  delete next[key]
  columnWidths.value = next
}

interface WidthPreview {
  left: number
  height: number
  width: number
}

const widthPreview = ref<WidthPreview | null>(null)
let previewTimer: ReturnType<typeof setTimeout> | undefined

const getColumnIndex = (column: ProTableColumn) => props.columns.indexOf(column)

const updateWidthPreview = (column: ProTableColumn) => {
  const bodyEl = tableBodyRef.value
  const index = getColumnIndex(column)
  if (!bodyEl || index < 0) {
    widthPreview.value = null
    return
  }
  const headerEl = bodyEl.querySelector<HTMLElement>(`.pro-col-${index}`)
  if (!headerEl) {
    widthPreview.value = null
    return
  }
  const bodyRect = bodyEl.getBoundingClientRect()
  const headerRect = headerEl.getBoundingClientRect()
  widthPreview.value = {
    left: headerRect.right - bodyRect.left,
    height: bodyRect.height,
    width: getSliderWidth(column),
  }
}

const showWidthPreview = (column: ProTableColumn) => {
  window.clearTimeout(previewTimer)
  nextTick(() => {
    requestAnimationFrame(() => updateWidthPreview(column))
  })
}

const handleColumnWidthInput = (column: ProTableColumn, value: number | number[]) => {
  setColumnWidth(getColumnKey(column), value)
  showWidthPreview(column)
}

const scheduleHideWidthPreview = () => {
  window.clearTimeout(previewTimer)
  previewTimer = window.setTimeout(() => {
    widthPreview.value = null
  }, 300)
}

const resetColumns = () => {
  hiddenColumnKeys.value = []
  columnOrder.value = []
  columnFixed.value = {}
  columnWidths.value = {}
  columnWidthEnabled.value = true
}

// 拖拽排序
const draggingIndex = ref<number | null>(null)
const dragOverIndex = ref<number | null>(null)

const onDragStart = (event: DragEvent, index: number) => {
  const target = event.target as HTMLElement | null
  // 仅允许从拖拽手柄发起排序，避免勾选框、下拉框误触发
  if (!target?.closest('.column-item__drag')) {
    event.preventDefault()
    return
  }
  draggingIndex.value = index
}

const onDragOver = (index: number) => {
  dragOverIndex.value = index
}

const onDrop = (index: number) => {
  const from = draggingIndex.value
  draggingIndex.value = null
  dragOverIndex.value = null
  if (from === null || from === index) return
  const keys = orderedColumns.value.map((column) => getColumnKey(column))
  const [moved] = keys.splice(from, 1)
  if (!moved) return
  keys.splice(index, 0, moved)
  columnOrder.value = keys
}

const onDragEnd = () => {
  draggingIndex.value = null
  dragOverIndex.value = null
}

// 全屏状态下打开列设置时先退出全屏，避免抽屉被全屏层遮挡
const openColumnSetting = async () => {
  if (isFullscreen.value) await exitFullscreen()
  columnDrawerVisible.value = true
}

// 列设置持久化
watch(
  [hiddenColumnKeys, columnOrder, columnFixed, columnWidths, columnWidthEnabled],
  () => {
    try {
      localStorage.setItem(
        columnSettingStorageKey.value,
        JSON.stringify({
          hidden: hiddenColumnKeys.value,
          order: columnOrder.value,
          fixed: columnFixed.value,
          width: columnWidths.value,
          widthEnabled: columnWidthEnabled.value,
        }),
      )
    } catch {
      // 本地存储不可用时忽略
    }
  },
  { deep: true },
)

watch(columnWidthEnabled, (enabled) => {
  if (enabled) return
  window.clearTimeout(previewTimer)
  widthPreview.value = null
})

watch(columnDrawerVisible, (visible) => {
  if (visible) return
  window.clearTimeout(previewTimer)
  widthPreview.value = null
})

onBeforeUnmount(() => {
  window.clearTimeout(previewTimer)
})

const handleDensityChange = (size: string | number | object) => {
  if (size === 'large' || size === 'default' || size === 'small') {
    tableSize.value = size
  }
}

const toNumber = (value: unknown, fallback: number) =>
  typeof value === 'number' ? value : fallback

// 分页参数（page / pageSize 常驻）
const page = ref(toNumber(props.initQuery.page, 1))
const pageSize = ref(toNumber(props.initQuery.pageSize, 10))

// 搜索表单数据：从 schema 默认值 + initQuery 中的非分页字段构建
const buildInitialSearch = (): ProRecord => {
  const m: ProRecord = {}
  props.searchColumns?.forEach((col) => {
    m[col.prop] = col.defaultValue ?? ''
  })
  Object.keys(props.initQuery).forEach((k) => {
    if (k !== 'page' && k !== 'pageSize') m[k] = props.initQuery[k]
  })
  return m
}

const searchModel = ref<ProRecord>(buildInitialSearch())
const searchFormRef = ref<InstanceType<typeof ProForm>>()

const resetSearchModel = () => {
  searchModel.value = buildInitialSearch()
}

const fetchData = async () => {
  loading.value = true
  try {
    const params: ProRecord = {
      page: page.value,
      pageSize: pageSize.value,
      ...searchModel.value,
    }
    const res = await props.request(params)
    list.value = res.list as ProRecord[]
    total.value = res.total
    emit('search', params)
  } catch {
    // 错误已在 request 拦截器统一提示，这里仅清空数据
    list.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  page.value = 1
  fetchData()
}

const handleReset = () => {
  resetSearchModel()
  searchFormRef.value?.resetFields()
  page.value = 1
  fetchData()
}

const handleSizeChange = (size: number) => {
  pageSize.value = size
  page.value = 1
  fetchData()
}

const handleCurrentChange = (current: number) => {
  page.value = current
  fetchData()
}

const handleSelectionChange = (rows: ProRecord[]) => {
  selectedRows.value = rows
}

const reload = () => fetchData()

const screenshotLoading = ref(false)

const downloadTableImage = async () => {
  const target = tableBodyRef.value
  if (!target || screenshotLoading.value || loading.value) return

  screenshotLoading.value = true
  try {
    const { toPng } = await import('html-to-image')
    const rootStyles = getComputedStyle(document.documentElement)
    const backgroundColor =
      rootStyles.getPropertyValue('--el-bg-color-overlay').trim() ||
      rootStyles.getPropertyValue('--el-bg-color').trim() ||
      '#ffffff'
    const dataUrl = await toPng(target, {
      backgroundColor,
      pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      cacheBust: true,
    })

    const baseName = (props.title || String(route.name ?? 'table')).replace(/[\\/:*?"<>|]/g, '-')
    const link = document.createElement('a')
    link.download = `${baseName}-${Date.now()}.png`
    link.href = dataUrl
    document.body.appendChild(link)
    link.click()
    link.remove()
    ElMessage.success('表格图片已下载')
  } catch {
    ElMessage.error('表格截屏失败')
  } finally {
    screenshotLoading.value = false
  }
}
const getQuery = () => ({
  page: page.value,
  pageSize: pageSize.value,
  ...searchModel.value,
})
const getSelectedRows = () => selectedRows.value

defineExpose({ reload, getQuery, getSelectedRows, fetchData })

onMounted(() => {
  if (props.immediate) fetchData()
})
</script>

<template>
  <div ref="tableContainerRef" class="pro-table">
    <!-- 搜索区 -->
    <div v-if="searchColumns?.length" class="pro-table__search">
      <ProForm
        ref="searchFormRef"
        :schema="searchColumns"
        v-model="searchModel"
        inline
        :collapsible="searchCollapsible"
        label-width="auto"
        @submit="handleSearch"
      />
      <div class="pro-table__search-actions">
        <el-button type="primary" @click="handleSearch">搜索</el-button>
        <el-button @click="handleReset">重置</el-button>
      </div>
    </div>

    <!-- 工具栏 -->
    <div
      v-if="
        showToolbar &&
        (title || $slots.toolbar || $slots['toolbar-title'] || hasBuiltinActions || selectedRows.length)
      "
      class="pro-table__toolbar"
    >
      <div class="pro-table__toolbar-left">
        <slot name="toolbar-title">
          <span v-if="title" class="pro-table__title">{{ title }}</span>
        </slot>

        <slot name="toolbar" />

        <span v-if="selectedRows.length" class="pro-table__selected">
          已选 {{ selectedRows.length }} 项
        </span>
      </div>

      <div class="pro-table__toolbar-right">
        <button
          v-if="showRefresh"
          type="button"
          class="pro-table__tool-btn"
          :class="{ 'is-loading': loading }"
          :disabled="loading"
          title="刷新"
          @click="reload"
        >
          <el-icon><Refresh /></el-icon>
        </button>

        <el-dropdown v-if="showDensity" trigger="click" @command="handleDensityChange">
          <button type="button" class="pro-table__tool-btn" title="表格密度">
            <el-icon><Rank /></el-icon>
          </button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item
                v-for="item in DENSITY_OPTIONS"
                :key="item.value"
                :command="item.value"
              >
                <span class="density-option">
                  <span class="density-icon">
                    <el-icon v-if="tableSize === item.value"><Check /></el-icon>
                  </span>
                  {{ item.label }}
                </span>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>

        <button
          v-if="showColumnSetting"
          type="button"
          class="pro-table__tool-btn"
          title="自定义列设置"
          @click="openColumnSetting"
        >
          <el-icon><Setting /></el-icon>
        </button>

        <button
          v-if="showScreenshot"
          type="button"
          class="pro-table__tool-btn"
          :class="{ 'is-loading': screenshotLoading }"
          :disabled="screenshotLoading || loading"
          title="表格截屏"
          @click="downloadTableImage"
        >
          <el-icon><Camera /></el-icon>
        </button>

        <button
          v-if="showFullscreen"
          type="button"
          class="pro-table__tool-btn"
          :class="{ 'is-active': isFullscreen }"
          :title="isFullscreen ? '退出全屏' : '全屏'"
          @click="toggleFullscreen"
        >
          <el-icon><FullScreen /></el-icon>
        </button>
      </div>
    </div>

    <!-- 表格 -->
    <div ref="tableBodyRef" class="pro-table__body">
      <el-table
        :data="list"
        :row-key="rowKey"
        :size="tableSize"
        border
        stripe
        style="width: 100%"
        v-bind="tableProps"
        @selection-change="handleSelectionChange"
      >
        <el-table-column
          v-for="col in visibleColumns"
          :key="String(col.prop ?? col.label ?? '')"
          :type="col.type"
          :index="col.index"
          :prop="col.prop"
          :label="col.label"
          :label-class-name="`pro-col-${getColumnIndex(col)}`"
          :width="getColumnWidth(col)"
          :min-width="col.minWidth"
          :align="col.align"
          :header-align="col.headerAlign"
          :fixed="getColumnFixed(col)"
          :sortable="col.sortable"
          :show-overflow-tooltip="col.showOverflowTooltip"
          :class-name="col.className"
          :resizable="col.resizable"
        >
          <!-- 自定义单元格：#cell-<prop>="{ row }" -->
          <template v-if="col.slot" #default="{ row }">
            <slot :name="`cell-${col.prop}`" :row="row" />
          </template>
          <template v-else-if="col.formatter" #default="{ row }">
            {{ col.formatter(row) }}
          </template>
        </el-table-column>
        <template #empty>
          <slot name="empty">
            <el-empty description="暂无数据" />
          </slot>
        </template>
      </el-table>

      <AppLoadingOverlay :visible="loading" />

      <!-- 列宽拖拽预览线 -->
      <div
        v-if="widthPreview"
        class="pro-table__resize-guide"
        :style="{ left: `${widthPreview.left}px`, height: `${widthPreview.height}px` }"
      >
        <span class="pro-table__resize-badge">{{ widthPreview.width }}px</span>
      </div>
    </div>

    <!-- 分页 -->
    <div v-if="pagination" class="pro-table__pagination">
      <el-pagination
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :page-sizes="pageSizes"
        :total="total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <!-- 自定义列设置 -->
    <el-drawer
      v-model="columnDrawerVisible"
      title="自定义列设置"
      direction="rtl"
      size="360px"
      append-to-body
      class="pro-table__column-drawer"
    >
      <div class="column-panel">
        <p class="column-panel__desc">拖拽调整顺序与列宽，勾选控制显示，并可为列设置固定位置</p>

        <div class="column-panel__actions">
          <el-checkbox
            :model-value="allColumnsVisible"
            :indeterminate="partiallyHidden"
            @change="toggleAllColumns"
          >
            全选
          </el-checkbox>
          <div class="column-panel__actions-right">
            <span class="column-panel__switch-label">列宽调整</span>
            <el-switch v-model="columnWidthEnabled" size="small" />
            <span class="column-panel__divider" />
            <el-button link type="primary" size="small" @click="resetColumns">重置</el-button>
          </div>
        </div>

        <div class="column-panel__list">
          <div
            v-for="(column, index) in orderedColumns"
            :key="getColumnKey(column)"
            class="column-item"
            :class="{
              'is-hidden': hiddenColumnKeys.includes(getColumnKey(column)),
              'is-dragging': draggingIndex === index,
              'is-drag-over': dragOverIndex === index && draggingIndex !== index,
            }"
            draggable="true"
            @dragstart="onDragStart($event, index)"
            @dragover.prevent="onDragOver(index)"
            @drop.prevent="onDrop(index)"
            @dragend="onDragEnd"
          >
            <div class="column-item__main">
              <el-icon class="column-item__drag"><Rank /></el-icon>

              <el-checkbox
                class="column-item__check"
                :model-value="!hiddenColumnKeys.includes(getColumnKey(column))"
                :disabled="
                  !hiddenColumnKeys.includes(getColumnKey(column)) && visibleColumns.length <= 1
                "
                @change="(value) => setColumnVisible(getColumnKey(column), Boolean(value))"
              >
                {{ getColumnLabel(column) }}
              </el-checkbox>

              <el-select
                :model-value="columnFixed[getColumnKey(column)] ?? 'none'"
                size="small"
                class="column-item__fixed"
                @change="(value) => setColumnFixed(getColumnKey(column), String(value))"
              >
                <el-option label="不固定" value="none" />
                <el-option label="固定左侧" value="left" />
                <el-option label="固定右侧" value="right" />
              </el-select>
            </div>

            <div class="column-item__width" :class="{ 'is-disabled': !columnWidthEnabled }">
              <span class="column-item__width-label">列宽</span>
              <el-slider
                class="column-item__width-slider"
                :model-value="getSliderWidth(column)"
                :min="40"
                :max="600"
                :step="1"
                :disabled="!columnWidthEnabled"
                @input="(value) => handleColumnWidthInput(column, value)"
                @change="scheduleHideWidthPreview"
              />
              <span class="column-item__width-value">{{ getWidthLabel(column) }}</span>
              <el-button
                v-if="hasCustomWidth(column)"
                link
                type="primary"
                size="small"
                :disabled="!columnWidthEnabled"
                @click="clearColumnWidth(getColumnKey(column))"
              >
                默认
              </el-button>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="column-panel__footer">
          <el-button @click="resetColumns">恢复默认</el-button>
          <el-button type="primary" @click="columnDrawerVisible = false">完成</el-button>
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<style scoped>
.pro-table__body {
  position: relative;
}

.pro-table__resize-guide {
  position: absolute;
  top: 0;
  z-index: 11;
  width: 2px;
  background: linear-gradient(
    to bottom,
    var(--el-color-primary),
    color-mix(in srgb, var(--el-color-primary) 35%, transparent)
  );
  box-shadow: 0 0 6px color-mix(in srgb, var(--el-color-primary) 45%, transparent);
  pointer-events: none;
}

.pro-table__resize-badge {
  position: absolute;
  top: 8px;
  left: 50%;
  padding: 1px 8px;
  border-radius: var(--app-radius-full);
  background-color: var(--el-color-primary);
  box-shadow: 0 4px 10px color-mix(in srgb, var(--el-color-primary) 35%, transparent);
  color: #fff;
  font-size: 11px;
  font-weight: 600;
  line-height: 18px;
  white-space: nowrap;
  transform: translateX(-50%);
}

.pro-table__search {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 16px;
  padding: 14px 16px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--app-radius);
  background-color: var(--el-fill-color-lighter);
}

.pro-table__search :deep(.el-form) {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: 12px 16px;
  min-width: 0;
}

.pro-table__search :deep(.el-form-item) {
  margin: 0;
}

.pro-table__search-actions {
  display: flex;
  gap: 8px;
  margin-left: auto;
}

.pro-table__search-actions :deep(.el-button + .el-button) {
  margin-left: 0;
}

.pro-table__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 32px;
  margin-bottom: 12px;
}

.pro-table__toolbar-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.pro-table__title {
  font-size: 15px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.pro-table__selected {
  padding: 2px 9px;
  border-radius: var(--app-radius-full);
  background-color: color-mix(in srgb, var(--el-color-primary) 10%, transparent);
  font-size: 12px;
  font-weight: 500;
  color: var(--el-color-primary);
}

.pro-table__toolbar-right {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  margin-left: auto;
}

.pro-table__toolbar :deep(.el-button + .el-button) {
  margin-left: 0;
}

.pro-table__tool-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: none;
  border-radius: var(--app-radius-sm);
  background: transparent;
  color: var(--el-text-color-regular);
  font-size: 16px;
  cursor: pointer;
  transition:
    background-color var(--app-transition),
    color var(--app-transition);
}

.pro-table__tool-btn:hover {
  background-color: var(--el-fill-color-light);
  color: var(--el-color-primary);
}

.pro-table__tool-btn:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.pro-table__tool-btn.is-active {
  background-color: color-mix(in srgb, var(--el-color-primary) 12%, transparent);
  color: var(--el-color-primary);
}

.pro-table__tool-btn.is-loading .el-icon {
  animation: pro-table-spin 0.8s linear infinite;
}

/* 自定义列设置 */
.column-panel {
  display: flex;
  flex-direction: column;
}

.column-panel__desc {
  margin-bottom: 14px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--el-text-color-secondary);
}

.column-panel__actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  padding: 8px 12px;
  border-radius: var(--app-radius);
  background-color: var(--el-fill-color-lighter);
}

.column-panel__actions-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.column-panel__switch-label {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.column-panel__divider {
  width: 1px;
  height: 14px;
  background-color: var(--el-border-color);
}

.column-panel__list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.column-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px 10px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--app-radius);
  background-color: var(--el-bg-color);
  user-select: none;
  transition:
    border-color var(--app-transition),
    background-color var(--app-transition),
    box-shadow var(--app-transition);
}

.column-item__main {
  display: flex;
  align-items: center;
  gap: 8px;
}

.column-item:hover {
  border-color: var(--el-color-primary-light-5);
  background-color: var(--el-fill-color-lighter);
}

.column-item.is-hidden {
  opacity: 0.55;
}

.column-item.is-dragging {
  opacity: 0.4;
}

.column-item.is-drag-over {
  border-color: var(--el-color-primary);
  box-shadow: 0 0 0 1px var(--el-color-primary) inset;
}

.column-item__drag {
  flex-shrink: 0;
  color: var(--el-text-color-placeholder);
  cursor: grab;
}

.column-item__drag:active {
  cursor: grabbing;
}

.column-item__check {
  flex: 1;
  min-width: 0;
}

.column-item__check :deep(.el-checkbox__label) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.column-item__fixed {
  flex-shrink: 0;
  width: 100px;
}

.column-item__width {
  display: flex;
  align-items: center;
  gap: 6px;
  padding-left: 22px;
}

.column-item__width.is-disabled {
  opacity: 0.45;
}

.column-item__width-label {
  flex-shrink: 0;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.column-item__width-slider {
  flex: 1;
  min-width: 0;
}

.column-item__width-slider :deep(.el-slider) {
  --el-slider-height: 4px;
  --el-slider-button-size: 12px;
  --el-slider-button-wrapper-size: 24px;
  --el-slider-button-wrapper-offset: -10px;

  height: 20px;
}

.column-item__width-slider :deep(.el-slider__runway) {
  margin: 8px 0;
}

.column-item__width-value {
  flex-shrink: 0;
  width: 42px;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--el-text-color-regular);
  text-align: right;
}

.column-panel__footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.density-option {
  display: inline-flex;
  align-items: center;
}

.density-icon {
  display: inline-flex;
  justify-content: center;
  width: 16px;
  margin-right: 6px;
}

.pro-table:fullscreen {
  padding: 20px;
  overflow: auto;
  background-color: var(--el-bg-color-page);
}

@keyframes pro-table-spin {
  to {
    transform: rotate(360deg);
  }
}

.pro-table__pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
</style>
