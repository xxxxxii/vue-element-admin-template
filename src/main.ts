// 先加载 Element Plus 基础样式，再加载项目样式，确保全局设计令牌与组件覆盖生效
import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'

import App from './App.vue'
import router from './router'
import { setupRouterGuard } from './router/guard'
import { permission } from './directives/permission'
import { useSettingsStore } from './stores/settings'
import { shouldUseMock } from './utils/mock-config'

// 初始化 mock：await 确保在应用挂载前完成注册，
// 避免刷新后初始导航的请求（如拉取用户信息）在 mock 就绪前发出而被误判为未授权
if (shouldUseMock()) {
  const { setupMock } = await import('./mock')
  setupMock()
}

const app = createApp(App)

// 全局注册 Element Plus 图标组件
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

app.use(createPinia())
app.use(router)

// 全局注册按钮权限指令 v-permission
app.directive('permission', permission)

// 提前初始化配置，使主题色在首屏渲染前写入 CSS 变量
useSettingsStore()

// 注册路由守卫（登录鉴权）
setupRouterGuard(router)

app.mount('#app')

// 首屏加载动画：Vue 完成挂载后淡出并移除
const bootLoader = document.getElementById('app-loading')
if (bootLoader) {
  requestAnimationFrame(() => {
    bootLoader.classList.add('is-hidden')
    window.setTimeout(() => bootLoader.remove(), 400)
  })
}
