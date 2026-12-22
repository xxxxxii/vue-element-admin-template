<script setup lang="ts">
import { computed } from 'vue'
import type { ScreenComponentOptions, ScreenDataSource } from '../types'
import { useDataSource } from './useDataSource'

interface TableColumn {
  key: string
  label: string
}

type TableRow = Record<string, string | number | boolean | null | undefined>

interface TableData {
  columns?: TableColumn[]
  rows?: TableRow[]
}

const props = withDefaults(
  defineProps<{
    title?: string
    dataSource?: ScreenDataSource | null
    options?: ScreenComponentOptions | null
  }>(),
  {
    title: '数据表格',
  },
)

const defaultData: TableData = {
  columns: [
    { key: 'name', label: '名称' },
    { key: 'value', label: '数值' },
    { key: 'rate', label: '占比' },
    { key: 'trend', label: '趋势' },
  ],
  rows: [
    { name: '华东区', value: '1,234', rate: '32.5%', trend: '↑ 12%' },
    { name: '华南区', value: '987', rate: '26.0%', trend: '↑ 8%' },
    { name: '华北区', value: '856', rate: '22.5%', trend: '↓ 3%' },
    { name: '西南区', value: '456', rate: '12.0%', trend: '↑ 5%' },
    { name: '西北区', value: '267', rate: '7.0%', trend: '↓ 1%' },
  ],
}

const { data, loading, error } = useDataSource<TableData>(props, defaultData)

const columns = computed(() => data.value?.columns ?? defaultData.columns ?? [])
const rows = computed(() => data.value?.rows ?? defaultData.rows ?? [])
const striped = computed(() => props.options?.striped !== false)
const compact = computed(() => props.options?.compact === true)
</script>

<template>
  <div class="preset-data-table" :class="{ compact }">
    <div v-if="title" class="table-title">{{ title }}</div>
    <div v-if="loading" class="table-loading">加载中...</div>
    <div v-else-if="error" class="table-error">{{ error }}</div>
    <div v-else class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th v-for="(column, index) in columns" :key="index">{{ column.label }}</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(row, rowIndex) in rows"
            :key="rowIndex"
            :class="{ 'row-even': striped && rowIndex % 2 === 0 }"
          >
            <td v-for="(column, columnIndex) in columns" :key="columnIndex">
              {{ row[column.key] }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.preset-data-table {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 8px;
  box-sizing: border-box;
}

.table-title {
  color: #e0e6f0;
  font-size: 14px;
  font-weight: 500;
  margin-bottom: 10px;
  padding-left: 4px;
}

.table-wrapper {
  flex: 1;
  overflow: auto;
}

.table-loading,
.table-error {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #999;
  font-size: 13px;
}

.table-error {
  color: #f56c6c;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

thead th {
  color: #999;
  font-weight: 500;
  text-align: left;
  padding: 8px 12px;
  border-bottom: 1px solid #2a3a5e;
  position: sticky;
  top: 0;
  background: #1a1a2e;
}

tbody tr {
  transition: background 0.2s;
}

tbody tr:hover {
  background: rgba(64, 158, 255, 0.1);
}

tbody tr.row-even {
  background: rgba(255, 255, 255, 0.02);
}

tbody td {
  color: #e0e6f0;
  padding: 8px 12px;
  border-bottom: 1px solid rgba(42, 58, 94, 0.3);
}

.preset-data-table.compact {
  padding: 4px;
}

.preset-data-table.compact thead th,
.preset-data-table.compact tbody td {
  padding: 4px 8px;
  font-size: 12px;
}
</style>
