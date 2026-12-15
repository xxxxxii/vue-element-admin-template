<script setup lang="ts">
import {
  QuestionFilled,
  Setting,
  TrendCharts,
  User,
  Download,
  Money,
  ShoppingCart,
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
</script>

<template>
  <div class="dashboard">
    <div class="page-header">
      <div>
        <h1 class="page-title">仪表盘</h1>
        <p class="page-subtitle">欢迎回来，这里是系统今日的运营概览</p>
      </div>
      <el-tag type="success" effect="light" round class="status-tag">
        <span class="status-dot" />
        系统运行正常
      </el-tag>
    </div>

    <el-row :gutter="20">
      <el-col v-for="item in stats" :key="item.title" :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-top">
            <span class="stat-icon" :class="`is-${item.tone}`">
              <el-icon><component :is="item.icon" /></el-icon>
            </span>
            <span class="stat-trend" :class="item.trendType">{{ item.trend }}</span>
          </div>
          <div class="stat-value">{{ item.value }}</div>
          <div class="stat-title">{{ item.title }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="content-row">
      <el-col :xs="24" :md="16">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="card-header">
              <span>访问趋势</span>
              <el-tag size="small" type="info" effect="plain" round>近 7 天</el-tag>
            </div>
          </template>
          <el-table :data="[]" style="width: 100%">
            <el-table-column prop="date" label="日期" />
            <el-table-column prop="pv" label="PV" />
            <el-table-column prop="uv" label="UV" />
          </el-table>
        </el-card>
      </el-col>
      <el-col :xs="24" :md="8">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="card-header"><span>快捷入口</span></div>
          </template>
          <div class="quick-actions">
            <el-button type="primary" plain :icon="User">新建用户</el-button>
            <el-button type="success" plain :icon="Download">导出报表</el-button>
            <el-button type="warning" plain :icon="Setting">系统设置</el-button>
            <el-button type="info" plain :icon="QuestionFilled">帮助文档</el-button>
          </div>
        </el-card>
      </el-col>
    </el-row>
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

.page-header .page-subtitle {
  margin: 0;
}

.status-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  margin-top: 4px;
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: var(--el-color-success);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--el-color-success) 20%, transparent);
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
  padding: 2px 9px;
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
  font-size: 27px;
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: -0.5px;
  font-variant-numeric: tabular-nums;
  color: var(--el-text-color-primary);
}

.stat-title {
  margin-top: 4px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.content-row {
  margin-top: 4px;
}

.panel-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.quick-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.quick-actions .el-button {
  width: calc(50% - 5px);
  margin-left: 0;
}
</style>
