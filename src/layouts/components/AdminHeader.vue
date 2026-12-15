<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { Fold, Expand, Setting } from '@element-plus/icons-vue'

import { useI18n } from '@/locales'
import { useUserStore } from '@/stores/user'
import type { LayoutMode } from '@/stores/settings'
import { setMockPreference, shouldUseMock } from '@/utils/mock-config'
import SidebarItem from './SidebarItem.vue'
import SettingsDialog from './SettingsDialog.vue'

withDefaults(
  defineProps<{
    /** 布局形态：侧边布局头部只放折叠 + 面包屑，顶部 / 混合布局放 logo + 横向一级菜单 */
    layout: LayoutMode
    /** 一级菜单，用于顶部 / 混合布局的横向菜单 */
    menus: readonly RouteRecordRaw[]
    /** 侧边菜单是否折叠 */
    collapse?: boolean
  }>(),
  { collapse: false },
)

const emit = defineEmits<{ (e: 'update:collapse', value: boolean): void }>()

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const { t } = useI18n()

const settingsVisible = ref(false)

// 当前路由所属的一级菜单路径，用于横向菜单高亮
const activeTopPath = computed(() => route.matched[1]?.path ?? '')

const breadcrumbs = computed(() =>
  route.matched
    .filter((m) => m.meta?.title)
    .map((m) => ({ title: t(String(m.meta?.title)), path: m.path })),
)

const handleSelect = (index: string) => {
  if (index !== route.path) router.push(index)
}

const handleLogout = async () => {
  await userStore.logout()
  ElMessage.success(t('layout.logoutSuccess'))
  router.push('/login')
}

// 暗黑模式：与 index.html 内联脚本使用相同 storageKey，避免首次闪烁
const isDark = useDark({
  selector: 'html',
  attribute: 'class',
  valueDark: 'dark',
  valueLight: '',
  storageKey: 'app-color-scheme',
})
const toggleDark = useToggle(isDark)

// 运行时 Mock 开关（仅开发环境可见），选择持久化到 localStorage
const isDev = import.meta.env.DEV
const mockEnabled = ref(shouldUseMock())
const toggleMock = async (val: string | number | boolean) => {
  if (!import.meta.env.DEV) return
  const on = Boolean(val)
  setMockPreference(on)
  const { enableMock, disableMock } = await import('@/mock')
  on ? enableMock() : disableMock()
  ElMessage.success(on ? t('layout.mockOn') : t('layout.mockOff'))
}
</script>

<template>
  <el-header class="header">
    <div class="header-left">
      <div v-if="layout !== 'side'" class="logo">
        <span class="logo-badge">
          <img src="@/assets/logo.svg" alt="logo" />
        </span>
        <span class="logo-text">{{ t('app.title') }}</span>
      </div>

      <el-menu
        v-if="layout === 'top'"
        mode="horizontal"
        :default-active="activeTopPath"
        class="header-menu"
        router
        @select="handleSelect"
      >
        <SidebarItem v-for="item in menus" :key="item.path" :item="item" />
      </el-menu>

      <template v-else>
        <el-icon class="collapse-btn" @click="emit('update:collapse', !collapse)">
          <Fold v-if="!collapse" />
          <Expand v-else />
        </el-icon>
        <el-breadcrumb separator="/" class="breadcrumb">
          <el-breadcrumb-item v-for="b in breadcrumbs" :key="b.path">
            {{ b.title }}
          </el-breadcrumb-item>
        </el-breadcrumb>
      </template>
    </div>

    <div class="header-right">
      <div v-if="isDev" class="mock-switch">
        <span class="mock-label">Mock</span>
        <el-switch v-model="mockEnabled" size="small" @change="toggleMock" />
      </div>
      <button
        class="icon-btn"
        type="button"
        :aria-label="t('layout.settings')"
        @click="settingsVisible = true"
      >
        <el-icon><Setting /></el-icon>
      </button>
      <button
        class="icon-btn"
        type="button"
        :aria-label="isDark ? t('layout.toLight') : t('layout.toDark')"
        @click="toggleDark()"
      >
        <el-icon v-if="isDark"><Sunny /></el-icon>
        <el-icon v-else><Moon /></el-icon>
      </button>
      <el-dropdown>
        <span class="user-info">
          <el-avatar :size="28" class="avatar">
            {{ userStore.userInfo?.nickname?.[0] || 'A' }}
          </el-avatar>
          <span class="username">{{ userStore.userInfo?.nickname || 'Admin' }}</span>
          <el-icon class="user-arrow"><ArrowDown /></el-icon>
        </span>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item>{{ t('layout.profile') }}</el-dropdown-item>
            <el-dropdown-item divided @click="handleLogout">
              {{ t('layout.logout') }}
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>

    <SettingsDialog v-model="settingsVisible" />
  </el-header>
</template>

<style scoped>
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-shrink: 0;
  width: 100%;
  min-width: 0;
  height: var(--app-header-height);
  background-color: var(--el-bg-color);
  border-bottom: 1px solid var(--el-border-color-lighter);
  padding: 0 20px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;
  flex: 1;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-right: 8px;
}

.logo-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: var(--app-radius);
  background-color: color-mix(in srgb, var(--el-color-primary) 10%, transparent);
}

.logo-badge img {
  width: 22px;
  height: 22px;
}

.logo-text {
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.2px;
  color: var(--el-text-color-primary);
  white-space: nowrap;
}

.header-menu {
  flex: 1;
  min-width: 0;
  overflow: hidden;
}

.header-menu :deep(.el-menu-item),
.header-menu :deep(.el-sub-menu__title) {
  height: var(--app-header-height);
  line-height: var(--app-header-height);
  font-size: 14px;
  font-weight: 500;
}

.collapse-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: var(--app-radius-sm);
  font-size: 18px;
  cursor: pointer;
  color: var(--el-text-color-regular);
  transition:
    background-color var(--app-transition),
    color var(--app-transition);
}

.collapse-btn:hover {
  background-color: var(--el-fill-color-light);
  color: var(--el-color-primary);
}

.breadcrumb {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  font-size: 13px;
}

.breadcrumb :deep(.el-breadcrumb__item) {
  white-space: nowrap;
}

.breadcrumb :deep(.el-breadcrumb__inner) {
  color: var(--el-text-color-secondary);
  font-weight: 400;
}

.breadcrumb :deep(.el-breadcrumb__item:last-child .el-breadcrumb__inner) {
  color: var(--el-text-color-primary);
  font-weight: 500;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.mock-switch {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-right: 4px;
  padding: 4px 10px;
  border-radius: var(--app-radius-full);
  background-color: var(--el-fill-color-light);
}

.mock-label {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  padding: 0;
  border: none;
  border-radius: var(--app-radius-sm);
  background: transparent;
  color: var(--el-text-color-regular);
  cursor: pointer;
  font-size: 17px;
  transition:
    background-color var(--app-transition),
    color var(--app-transition);
}

.icon-btn:hover {
  background-color: var(--el-fill-color-light);
  color: var(--el-color-primary);
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: 4px;
  padding: 4px 10px 4px 4px;
  border-radius: var(--app-radius-full);
  cursor: pointer;
  outline: none;
  transition: background-color var(--app-transition);
}

.user-info:hover {
  background-color: var(--el-fill-color-light);
}

.username {
  max-width: 140px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  font-weight: 500;
  color: var(--el-text-color-regular);
}

.user-arrow {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.avatar {
  flex-shrink: 0;
  background: linear-gradient(
    135deg,
    var(--el-color-primary),
    var(--el-color-primary-light-3)
  );
  color: #fff;
  font-size: 13px;
  font-weight: 600;
}
</style>
