<script setup lang="ts">
import type { ProOptionValue, ProRemoteQuery, ProRemoteResult, ProSelectOption } from './types'

// size / style / collapse-tags 等未声明属性直接透传到 el-select
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: ProOptionValue | ProOptionValue[]
    /** 远程请求：入参 { keyword, page, pageSize }，返回 { list, total } */
    request: (query: ProRemoteQuery) => Promise<ProRemoteResult>
    multiple?: boolean
    placeholder?: string
    clearable?: boolean
    disabled?: boolean
    /** 每页加载条数 */
    pageSize?: number
    /** 输入防抖毫秒数 */
    debounce?: number
    /** 回显选项：外部只有 value 时用它兜底展示 label（编辑页从详情接口拿） */
    initialOptions?: ProSelectOption[]
  }>(),
  {
    modelValue: undefined,
    multiple: false,
    placeholder: '请选择',
    clearable: true,
    disabled: false,
    pageSize: 20,
    debounce: 300,
    initialOptions: () => [],
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: ProOptionValue | ProOptionValue[] | undefined): void
  (e: 'change', value: ProOptionValue | ProOptionValue[] | undefined): void
}>()

// value -> label 缓存：已选中但不在当前列表里的值，靠它渲染文本而不是原始 id
const labelCache = new Map<string, string>()

const options = ref<ProSelectOption[]>([])
const loading = ref(false)
const total = ref(0)
const page = ref(1)
const keyword = ref('')

const value = computed({
  get: () => props.modelValue,
  set: (val) => {
    emit('update:modelValue', val)
    emit('change', val)
  },
})

const selectedValues = computed<ProOptionValue[]>(() => {
  const val = props.modelValue
  if (Array.isArray(val)) return val
  return val === undefined ? [] : [val]
})

/** 展示选项 = 回显选项 + 已加载选项 + 已选值兜底 */
const mergedOptions = computed<ProSelectOption[]>(() => {
  const map = new Map<string, ProSelectOption>()
  const push = (opt: ProSelectOption) => {
    const key = String(opt.value)
    labelCache.set(key, opt.label)
    if (!map.has(key)) map.set(key, opt)
  }
  props.initialOptions.forEach(push)
  options.value.forEach(push)
  selectedValues.value.forEach((val) => {
    const key = String(val)
    if (!map.has(key)) map.set(key, { label: labelCache.get(key) ?? key, value: val })
  })
  return [...map.values()]
})

const hasMore = computed(() => options.value.length > 0 && options.value.length < total.value)

// 请求序号：搜索与加载更多并发时，只接受最后一次请求的结果
let requestId = 0

const fetchOptions = async (reset: boolean) => {
  const current = ++requestId
  loading.value = true
  try {
    const res = await props.request({
      keyword: keyword.value,
      page: page.value,
      pageSize: props.pageSize,
    })
    if (current !== requestId) return
    options.value = reset ? res.list : [...options.value, ...res.list]
    total.value = res.total
  } catch {
    // 错误已由 request 拦截器统一提示，这里仅清空
    if (current === requestId && reset) {
      options.value = []
      total.value = 0
    }
  } finally {
    if (current === requestId) loading.value = false
  }
}

let debounceTimer: ReturnType<typeof setTimeout> | undefined

// el-select 的 remote-method，输入时触发
const handleSearch = (query: string) => {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    keyword.value = query.trim()
    page.value = 1
    fetchOptions(true)
  }, props.debounce)
}

const loadMore = () => {
  if (loading.value || !hasMore.value) return
  page.value += 1
  fetchOptions(false)
}

// 首次展开时拉取默认数据
const handleVisibleChange = (visible: boolean) => {
  if (visible && !options.value.length) {
    page.value = 1
    fetchOptions(true)
  }
}

const reload = () => {
  page.value = 1
  return fetchOptions(true)
}

defineExpose({ reload, loading })
</script>

<template>
  <el-select
    v-model="value"
    class="pro-remote-select"
    :multiple="multiple"
    :placeholder="placeholder"
    :clearable="clearable"
    :disabled="disabled"
    :loading="loading"
    filterable
    remote
    :remote-method="handleSearch"
    v-bind="$attrs"
    @visible-change="handleVisibleChange"
  >
    <el-option
      v-for="opt in mergedOptions"
      :key="String(opt.value)"
      :label="opt.label"
      :value="opt.value"
      :disabled="opt.disabled"
    >
      <!-- 自定义选项内容：#option="{ option }" -->
      <slot name="option" :option="opt">{{ opt.label }}</slot>
    </el-option>

    <!-- 下拉底部：分页加载更多 -->
    <template v-if="hasMore" #footer>
      <div class="pro-remote-select__more" @click="loadMore">
        {{ loading ? '加载中…' : `加载更多（${options.length}/${total}）` }}
      </div>
    </template>

    <template #empty>
      <div class="pro-remote-select__empty">{{ loading ? '加载中…' : '暂无数据' }}</div>
    </template>
  </el-select>
</template>

<style scoped>
.pro-remote-select {
  width: 100%;
}

.pro-remote-select__more {
  padding: 6px 0;
  text-align: center;
  font-size: 12px;
  color: var(--el-color-primary);
  cursor: pointer;
  border-top: 1px solid var(--el-border-color-lighter);
}

.pro-remote-select__more:hover {
  background: var(--el-fill-color-light);
}

.pro-remote-select__empty {
  padding: 10px 0;
  text-align: center;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}
</style>
