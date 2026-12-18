<script setup lang="ts">
import {
  ArrowRight,
  Connection,
  Document,
  Menu,
  Operation,
  Platform,
} from '@element-plus/icons-vue'

const features = [
  {
    title: '路由与权限',
    description: '包含动态菜单、路由访问控制及用户、角色、菜单管理示例。',
    icon: Menu,
    link: '/docs/usage',
    linkText: '查看项目用法',
  },
  {
    title: '可复用组件',
    description: '提供通用页面组件与 Pro 系列业务组件，并配有可操作的示例。',
    icon: Operation,
    link: '/docs/components',
    linkText: '浏览组件文档',
  },
  {
    title: '接口与数据',
    description: '集成请求封装、TanStack Query 和本地 Mock，便于快速开发演示功能。',
    icon: Connection,
    link: '/api-demo',
    linkText: '查看接口示例',
  },
]

const techStack = [
  'Vue 3',
  'TypeScript',
  'Vite',
  'Element Plus',
  'Pinia',
  'Vue Router',
  'TanStack Query',
]
</script>

<template>
  <div class="about-page">
    <el-card class="about-hero" shadow="never">
      <div class="hero-content">
        <div class="hero-mark">
          <el-icon><Platform /></el-icon>
        </div>
        <div class="hero-copy">
          <div class="hero-title-row">
            <h1 class="page-title">关于 Vue Admin</h1>
            <el-tag type="primary" effect="light" round>管理后台模板</el-tag>
          </div>
          <p>
            一个面向后台管理项目的 Vue 3 起步模板，整合常用工程配置、权限路由、业务组件和开发文档，
            帮助团队快速搭建可扩展的管理界面。
          </p>
          <div class="hero-actions">
            <router-link to="/docs/usage">
              <el-button type="primary" :icon="Document">开始使用</el-button>
            </router-link>
            <router-link to="/pro-demo">
              <el-button plain>查看组件演示</el-button>
            </router-link>
          </div>
        </div>
      </div>
    </el-card>

    <section class="section-block">
      <div class="section-heading">
        <h2>模板能力</h2>
        <p>从项目骨架到交互示例，覆盖常见管理后台开发场景。</p>
      </div>
      <el-row :gutter="16">
        <el-col v-for="feature in features" :key="feature.title" :xs="24" :md="8">
          <el-card class="feature-card" shadow="hover">
            <div class="feature-icon">
              <el-icon><component :is="feature.icon" /></el-icon>
            </div>
            <h3>{{ feature.title }}</h3>
            <p>{{ feature.description }}</p>
            <router-link :to="feature.link" class="feature-link">
              {{ feature.linkText }} <el-icon><ArrowRight /></el-icon>
            </router-link>
          </el-card>
        </el-col>
      </el-row>
    </section>

    <el-row :gutter="16" class="details-row">
      <el-col :xs="24" :lg="14">
        <el-card shadow="never" class="details-card">
          <template #header>
            <div class="card-title">技术栈</div>
          </template>
          <p class="stack-intro">项目基于成熟的 Vue 生态构建，可按业务需要继续扩展。</p>
          <div class="tech-stack">
            <el-tag v-for="technology in techStack" :key="technology" effect="plain">
              {{ technology }}
            </el-tag>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :lg="10">
        <el-card shadow="never" class="details-card">
          <template #header>
            <div class="card-title">快速入口</div>
          </template>
          <div class="quick-links">
            <router-link to="/docs/components">通用组件文档</router-link>
            <router-link to="/docs/pro-components">封装组件文档</router-link>
            <router-link to="/docs/project-config">项目配置指南</router-link>
            <router-link to="/common-components">通用组件演示</router-link>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <p class="about-footnote">仪表盘中的运营指标为演示数据；业务项目可接入自己的接口和数据源。</p>
  </div>
</template>

<style scoped>
.about-page {
  max-width: 1280px;
  margin: 0 auto;
}

.about-hero {
  overflow: hidden;
  border: 0;
  background:
    radial-gradient(
      circle at 90% 15%,
      color-mix(in srgb, var(--el-color-primary) 14%, transparent),
      transparent 34%
    ),
    var(--el-bg-color);
}

.hero-content {
  display: flex;
  align-items: flex-start;
  gap: 24px;
  padding: 12px 4px;
}

.hero-mark {
  display: flex;
  flex: 0 0 60px;
  align-items: center;
  justify-content: center;
  width: 60px;
  height: 60px;
  border-radius: 18px;
  color: var(--el-color-primary);
  background: color-mix(in srgb, var(--el-color-primary) 12%, transparent);
  font-size: 30px;
}

.hero-copy {
  max-width: 760px;
}

.hero-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.hero-title-row .page-title {
  margin: 0;
}

.hero-copy > p {
  margin: 14px 0 18px;
  color: var(--el-text-color-regular);
  line-height: 1.8;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.hero-actions a {
  text-decoration: none;
}

.section-block {
  margin-top: 28px;
}

.section-heading {
  margin-bottom: 14px;
}

.section-heading h2 {
  margin: 0;
  color: var(--el-text-color-primary);
  font-size: 18px;
}

.section-heading p,
.stack-intro {
  margin: 6px 0 0;
  color: var(--el-text-color-secondary);
  font-size: 13px;
}

.feature-card {
  height: 100%;
  margin-bottom: 16px;
}

.feature-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  color: var(--el-color-primary);
  background: color-mix(in srgb, var(--el-color-primary) 10%, transparent);
  font-size: 20px;
}

.feature-card h3 {
  margin: 16px 0 8px;
  color: var(--el-text-color-primary);
  font-size: 15px;
}

.feature-card p {
  min-height: 44px;
  margin: 0 0 12px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
  line-height: 1.7;
}

.feature-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--el-color-primary);
  font-size: 13px;
  text-decoration: none;
}

.details-row {
  margin-top: 4px;
}

.details-card {
  height: 100%;
  margin-bottom: 16px;
}

.card-title {
  color: var(--el-text-color-primary);
  font-weight: 600;
}

.tech-stack {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 16px;
}

.quick-links {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.quick-links a {
  color: var(--el-color-primary);
  font-size: 13px;
  text-decoration: none;
}

.quick-links a:hover,
.feature-link:hover {
  color: var(--el-color-primary-light-3);
}

.about-footnote {
  margin: 4px 0 0;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  text-align: right;
}

@media (max-width: 600px) {
  .hero-content {
    flex-direction: column;
    gap: 16px;
  }

  .quick-links {
    grid-template-columns: 1fr;
  }
}
</style>
