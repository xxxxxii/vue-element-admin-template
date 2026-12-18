<script setup lang="ts">
import { computed } from 'vue'
import { ElMessage } from 'element-plus'
import {
  Connection,
  Document,
  Download,
  Money,
  Operation,
  ShoppingCart,
  TrendCharts,
  User,
} from '@element-plus/icons-vue'

const stats = [
  {
    title: '总用户数',
    value: '12,486',
    trend: '+12%',
    trendType: 'up',
    icon: User,
    tone: 'primary',
  },
  {
    title: '今日订单',
    value: '1,024',
    trend: '+5.2%',
    trendType: 'up',
    icon: ShoppingCart,
    tone: 'success',
  },
  {
    title: '营收总额',
    value: '¥86,420',
    trend: '+8.1%',
    trendType: 'up',
    icon: Money,
    tone: 'warning',
  },
  {
    title: '活跃用户',
    value: '3,271',
    trend: '-2.4%',
    trendType: 'down',
    icon: TrendCharts,
    tone: 'danger',
  },
]

const visitTrend = [
  { day: '周一', pv: 1180, uv: 760 },
  { day: '周二', pv: 1450, uv: 920 },
  { day: '周三', pv: 1260, uv: 840 },
  { day: '周四', pv: 1720, uv: 1100 },
  { day: '周五', pv: 1580, uv: 1020 },
  { day: '周六', pv: 1920, uv: 1280 },
  { day: '周日', pv: 1760, uv: 1160 },
]

const maxVisit = Math.max(...visitTrend.map((item) => item.pv))
const activityList = [
  { time: '14:32', actor: '张三', action: '创建了新用户', status: '已完成', type: 'success' },
  { time: '13:58', actor: '李四', action: '更新了角色权限', status: '已完成', type: 'success' },
  { time: '11:20', actor: '王五', action: '提交了数据导出', status: '处理中', type: 'warning' },
  { time: '09:46', actor: '赵六', action: '登录管理后台', status: '已完成', type: 'success' },
]
const quickActions = [
  { title: '用户管理', to: '/system/user', icon: User, tone: 'primary' },
  { title: '接口示例', to: '/api-demo', icon: Connection, tone: 'success' },
  { title: '组件演示', to: '/pro-demo', icon: Operation, tone: 'warning' },
  { title: '使用文档', to: '/docs/usage', icon: Document, tone: 'info' },
]

const currentDate = computed(() =>
  new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  }).format(new Date()),
)

const exportReport = () => {
  const rows = [
    ['指标', '数值', '较昨日'],
    ...stats.map((item) => [item.title, item.value, item.trend]),
  ]
  const csv = rows
    .map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(','))
    .join('\r\n')
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `dashboard-report-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  ElMessage.success('演示报表已导出')
}
</script>

<template>
  <div class="dashboard">
    <header class="page-header">
      <div>
        <h1 class="page-title">仪表盘</h1>
        <p class="page-subtitle">欢迎回来，以下是当前运营数据概览。</p>
        <p class="current-date">{{ currentDate }}</p>
      </div>
      <div class="header-status">
        <el-tag type="success" effect="light" round>
          <span class="status-dot" />
          系统运行正常
        </el-tag>
        <el-tag type="info" effect="plain" round>演示数据</el-tag>
      </div>
    </header>

    <el-row :gutter="20">
      <el-col v-for="item in stats" :key="item.title" :xs="24" :sm="12" :xl="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-top">
            <span class="stat-icon" :class="`is-${item.tone}`">
              <el-icon><component :is="item.icon" /></el-icon>
            </span>
            <span class="stat-trend" :class="item.trendType">
              <el-icon><TrendCharts /></el-icon>
              {{ item.trend }}
            </span>
          </div>
          <div class="stat-value">{{ item.value }}</div>
          <div class="stat-title">{{ item.title }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="content-row">
      <el-col :xs="24" :xl="15">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="card-header">
              <div>
                <h2>访问趋势</h2>
                <p>近 7 天页面访问量与独立访客</p>
              </div>
              <el-tag size="small" type="info" effect="plain" round>近 7 天</el-tag>
            </div>
          </template>
          <div class="trend-chart" role="img" aria-label="近七天页面访问量与独立访客柱状图">
            <div v-for="item in visitTrend" :key="item.day" class="trend-day">
              <div class="trend-bars">
                <span
                  class="trend-bar pv"
                  :style="{ height: `${(item.pv / maxVisit) * 100}%` }"
                  :title="`${item.day} PV：${item.pv}`"
                />
                <span
                  class="trend-bar uv"
                  :style="{ height: `${(item.uv / maxVisit) * 100}%` }"
                  :title="`${item.day} UV：${item.uv}`"
                />
              </div>
              <span class="trend-day__label">{{ item.day }}</span>
            </div>
          </div>
          <div class="chart-legend">
            <span><i class="legend-dot pv" />页面访问（PV）</span>
            <span><i class="legend-dot uv" />独立访客（UV）</span>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :xl="9">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="card-header">
              <div>
                <h2>快捷入口</h2>
                <p>常用页面与操作</p>
              </div>
            </div>
          </template>
          <div class="quick-actions">
            <router-link
              v-for="action in quickActions"
              :key="action.to"
              :to="action.to"
              class="quick-action"
              :class="`is-${action.tone}`"
            >
              <el-icon><component :is="action.icon" /></el-icon>
              <span>{{ action.title }}</span>
            </router-link>
            <el-button class="export-action" :icon="Download" @click="exportReport">
              导出概览 CSV
            </el-button>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="activity-card">
      <template #header>
        <div class="card-header">
          <div>
            <h2>最近动态</h2>
            <p>管理后台中的近期操作记录</p>
          </div>
          <el-tag size="small" effect="plain">最近 4 条</el-tag>
        </div>
      </template>
      <el-table :data="activityList" style="width: 100%">
        <el-table-column prop="time" label="时间" width="100" />
        <el-table-column prop="actor" label="操作人" width="120" />
        <el-table-column prop="action" label="操作内容" min-width="180" />
        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="row.type" effect="light" round>{{ row.status }}</el-tag>
          </template>
        </el-table-column>
      </el-table>
      <p class="demo-note">概览指标、趋势和动态为模板演示数据，接入业务接口后可替换为实时数据。</p>
    </el-card>
  </div>
</template>

<style scoped>
.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}

.page-header .page-title {
  margin-bottom: 4px;
}

.page-header .page-subtitle,
.current-date {
  margin: 0;
  color: var(--el-text-color-secondary);
}

.current-date {
  margin-top: 6px;
  font-size: 13px;
}

.header-status {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 4px;
}

.status-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  margin-right: 6px;
  border-radius: 50%;
  background-color: var(--el-color-success);
  vertical-align: middle;
}

.stat-card {
  margin-bottom: 20px;
}

.stat-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.stat-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  font-size: 20px;
}

.stat-icon.is-primary {
  color: var(--el-color-primary);
  background-color: color-mix(in srgb, var(--el-color-primary) 12%, transparent);
}

.stat-icon.is-success {
  color: var(--el-color-success);
  background-color: color-mix(in srgb, var(--el-color-success) 12%, transparent);
}

.stat-icon.is-warning {
  color: var(--el-color-warning);
  background-color: color-mix(in srgb, var(--el-color-warning) 14%, transparent);
}

.stat-icon.is-danger {
  color: var(--el-color-danger);
  background-color: color-mix(in srgb, var(--el-color-danger) 12%, transparent);
}

.stat-trend {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: var(--app-radius-full);
  font-size: 12px;
  font-weight: 600;
}

.stat-trend.up {
  color: var(--el-color-success);
  background-color: color-mix(in srgb, var(--el-color-success) 12%, transparent);
}

.stat-trend.down {
  color: var(--el-color-danger);
  background-color: color-mix(in srgb, var(--el-color-danger) 12%, transparent);
}

.stat-value {
  margin-top: 16px;
  color: var(--el-text-color-primary);
  font-size: 27px;
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: -0.5px;
  font-variant-numeric: tabular-nums;
}

.stat-title {
  margin-top: 4px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
}

.content-row {
  margin-top: 4px;
}

.panel-card,
.activity-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.card-header h2 {
  margin: 0;
  color: var(--el-text-color-primary);
  font-size: 15px;
  font-weight: 600;
}

.card-header p {
  margin: 4px 0 0;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  font-weight: 400;
}

.trend-chart {
  display: flex;
  align-items: stretch;
  justify-content: space-around;
  height: 210px;
  padding: 12px 8px 0;
  border-bottom: 1px solid var(--el-border-color-lighter);
  background: repeating-linear-gradient(
    to bottom,
    transparent 0,
    transparent 51px,
    var(--el-border-color-extra-light) 52px
  );
}

.trend-day {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  min-width: 24px;
}

.trend-bars {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 5px;
  width: 100%;
  height: 172px;
}

.trend-bar {
  display: block;
  width: min(22%, 18px);
  min-height: 4px;
  border-radius: 5px 5px 0 0;
  transition: height 180ms ease;
}

.trend-bar.pv,
.legend-dot.pv {
  background: var(--el-color-primary);
}

.trend-bar.uv,
.legend-dot.uv {
  background: var(--el-color-success);
}

.trend-day__label {
  padding: 8px 0;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.chart-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  margin-top: 12px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.chart-legend span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.legend-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.quick-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.quick-action {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  min-height: 40px;
  padding: 8px 12px;
  border: 1px solid var(--el-border-color);
  border-radius: var(--el-border-radius-base);
  color: var(--el-text-color-regular);
  background: var(--el-bg-color);
  font-size: 13px;
  transition:
    border-color 0.2s,
    color 0.2s,
    background-color 0.2s;
  text-decoration: none;
}

.quick-action:hover {
  border-color: var(--el-color-primary);
  color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
}

.quick-action.is-primary > .el-icon {
  color: var(--el-color-primary);
}

.quick-action.is-success > .el-icon {
  color: var(--el-color-success);
}

.quick-action.is-warning > .el-icon {
  color: var(--el-color-warning);
}

.quick-action.is-info > .el-icon {
  color: var(--el-color-info);
}

.export-action {
  width: 100%;
  margin: 0;
}

.export-action {
  grid-column: 1 / -1;
}

.demo-note {
  margin: 12px 0 0;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

@media (max-width: 600px) {
  .page-header {
    flex-direction: column;
  }

  .header-status {
    justify-content: flex-start;
  }
}
</style>
