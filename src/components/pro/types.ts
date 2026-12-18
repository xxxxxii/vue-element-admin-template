/** 通用对象类型，用于替代显式 any */
export type ProRecord = Record<string, unknown>

/** 选项值类型（select / radio / checkbox） */
export type ProOptionValue = string | number | boolean

/** ProForm / ProTable 搜索区支持的字段组件类型 */
export type FormComponent =
  | 'input'
  | 'textarea'
  | 'select'
  | 'date-picker'
  | 'switch'
  | 'number'
  | 'radio'
  | 'checkbox'
  | 'upload'

/** 表单项配置（ProForm schema 项 / ProTable searchColumns 项） */
export interface FormSchema {
  /** 字段名，对应表单数据对象的 key */
  prop: string
  label: string
  component: FormComponent
  /** 透传给字段组件的 props；inline 模式下 style.width 会作为字段宽度 */
  componentProps?: Record<string, unknown>
  /** select / radio / checkbox 的可选项 */
  options?: Array<{ label: string; value: ProOptionValue }>
  /** 字段默认值，初始化表单 / 重置搜索时使用 */
  defaultValue?: unknown
  /** 日期范围直接映射到表单 model 中的起止字段 */
  rangeKey?: [startKey: string, endKey: string]
  /** 栅格占比（满行 24）；inline 模式下优先于 componentProps.span */
  span?: number
  /** 是否渲染该项，支持根据其他字段动态判断 */
  show?: boolean | ((model: ProRecord) => boolean)
  /** 透传给 el-form-item 的额外属性 */
  formItemProps?: Record<string, unknown>
}

/** ProTable 列配置（对应 el-table-column 常用属性） */
export interface ProTableColumn<T = ProRecord> {
  /** 数据字段名；自定义列（如操作列）可不传 */
  prop?: string
  /** 表头标题；selection / index 等特殊列可不传 */
  label?: string
  /** 列类型：默认 / 多选 / 序号 / 展开 */
  type?: 'default' | 'selection' | 'index' | 'expand'
  /** 分页或数据刷新时保留该选择列的选中状态，默认对 selection 列启用 */
  reserveSelection?: boolean
  /** type 为 index 时的序号计算 */
  index?: number | ((index: number) => number)
  width?: number | string
  minWidth?: number | string
  align?: 'left' | 'center' | 'right'
  headerAlign?: 'left' | 'center' | 'right'
  fixed?: 'left' | 'right' | boolean
  sortable?: boolean | 'custom'
  showOverflowTooltip?: boolean
  className?: string
  resizable?: boolean
  /** 简单格式化，返回展示文本 */
  formatter?: (row: T) => string | number
  /** 是否启用自定义单元格插槽，父组件使用 #cell-<prop>="{ row }" */
  slot?: boolean
}

/** 下拉选项（ProRemoteSelect 使用） */
export interface ProSelectOption {
  label: string
  value: ProOptionValue
  disabled?: boolean
}

/** 远程搜索 / 远程表格的统一查询参数 */
export interface ProRemoteQuery {
  /** 搜索关键词，空串表示不过滤 */
  keyword: string
  page: number
  pageSize: number
  /** 自定义搜索插槽追加的筛选条件 */
  [key: string]: unknown
}

/** 远程搜索返回结果 */
export interface ProRemoteResult {
  list: ProSelectOption[]
  total: number
}

/** ProDescriptions 列配置 */
export interface ProDescriptionsColumn<T = ProRecord> {
  prop?: string
  label: string
  component?: FormComponent
  componentProps?: Record<string, unknown>
  options?: FormSchema['options']
  rangeKey?: FormSchema['rangeKey']
  show?: FormSchema['show']
  formatter?: (row: T) => string | number
  slot?: boolean
  /** 组件配置列按 24 等分栅格配置；传统描述列按 el-descriptions 列数配置 */
  span?: number
}
