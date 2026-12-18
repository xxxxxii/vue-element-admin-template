<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { useI18n } from '@/locales'
import { useSettingsStore } from '@/stores/settings'
import { filterRoutesByPermission } from '@/utils/route-permission'
import AdminHeader from './components/AdminHeader.vue'
import SidebarItem from './components/SidebarItem.vue'
import TagsView from './components/TagsView.vue'

const route = useRoute()
const router = useRouter()
const settings = useSettingsStore()
const { t } = useI18n()

const isCollapse = ref(false)

// 从根路由的 children 生成菜单（按权限过滤，无权限的路由/分组不展示）
const menuList = computed(() => {
  const root = router.options.routes.find((r) => r.path === '/')
  return filterRoutesByPermission(root?.children ?? [])
})

const layout = computed(() => settings.layout)
const asideWidth = computed(() => (isCollapse.value ? '64px' : '220px'))

// 页签「刷新」：递增 key 使当前 router-view 重新挂载
const viewKey = ref(0)
const reloadView = () => {
  viewKey.value++
}
</script>

<template>
  <!-- 侧边布局：整列侧边栏，头部位于内容列顶部 -->
  <el-container v-if="layout === 'side'" class="admin-layout">
    <el-aside :width="asideWidth" class="aside" :class="{ 'is-collapsed': isCollapse }">
      <div class="logo">
        <span class="logo-badge">
          <img src="@/assets/logo.svg" alt="logo" />
        </span>
        <span v-show="!isCollapse" class="logo-text">{{ t('app.title') }}</span>
      </div>
      <el-menu
        :default-active="route.path"
        :collapse="isCollapse"
        :collapse-transition="false"
        background-color="transparent"
        text-color="var(--el-text-color-regular)"
        active-text-color="var(--el-color-primary)"
        router
      >
        <SidebarItem v-for="item in menuList" :key="item.path" :item="item" />
      </el-menu>
    </el-aside>

    <el-container direction="vertical">
      <AdminHeader
        layout="side"
        :menus="menuList"
        :collapse="isCollapse"
        @update:collapse="isCollapse = $event"
      />
      <TagsView v-if="settings.showTagsView" @refresh="reloadView" />
      <el-main class="main">
        <router-view v-slot="{ Component }">
          <Transition name="page-transition" mode="out-in">
            <component :is="Component" :key="`${route.fullPath}:${viewKey}`" />
          </Transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>

  <!-- 顶部 / 混合布局：头部通栏，下方左右分栏 -->
  <el-container v-else direction="vertical" class="admin-layout">
    <AdminHeader
      :layout="layout"
      :menus="menuList"
      :collapse="isCollapse"
      @update:collapse="isCollapse = $event"
    />
    <el-container direction="horizontal" class="layout-body">
      <el-aside
        v-if="layout === 'mix'"
        :width="asideWidth"
        class="aside"
        :class="{ 'is-collapsed': isCollapse }"
      >
        <el-menu
          :default-active="route.path"
          :collapse="isCollapse"
          :collapse-transition="false"
          background-color="transparent"
          text-color="var(--el-text-color-regular)"
          active-text-color="var(--el-color-primary)"
          router
        >
          <SidebarItem v-for="item in menuList" :key="item.path" :item="item" />
        </el-menu>
      </el-aside>
      <el-container direction="vertical">
        <TagsView v-if="settings.showTagsView" @refresh="reloadView" />
        <el-main class="main">
          <router-view v-slot="{ Component }">
            <Transition name="page-transition" mode="out-in">
              <component :is="Component" :key="`${route.fullPath}:${viewKey}`" />
            </Transition>
          </router-view>
        </el-main>
      </el-container>
    </el-container>
  </el-container>
</template>

<style scoped>
.admin-layout {
  height: 100vh;
  overflow: hidden;
  background-color: var(--el-bg-color-page);
}

.aside {
  display: flex;
  flex-direction: column;
  background-color: var(--el-bg-color);
  border-right: 1px solid var(--el-border-color-lighter);
  transition:
    width 0.28s var(--app-transition),
    background-color var(--app-transition-slow);
  overflow-x: hidden;
  overflow-y: auto;
}

.logo {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 10px;
  height: var(--app-header-height);
  padding: 0 20px;
  border-bottom: 1px solid var(--el-border-color-lighter);
  overflow: hidden;
}

.aside.is-collapsed .logo {
  justify-content: center;
  padding: 0;
}

.logo-badge {
  display: flex;
  flex-shrink: 0;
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

.aside :deep(.el-menu) {
  flex: 1;
  padding: 8px 0;
  background-color: transparent;
}

.layout-body {
  flex: 1;
  min-height: 0;
}

.main {
  background-color: var(--el-bg-color);
  padding: var(--app-content-padding);
  overflow-y: auto;
}

.page-transition-enter-active,
.page-transition-leave-active {
  transition:
    opacity 0.14s ease,
    transform 0.14s ease;
}

.page-transition-enter-from,
.page-transition-leave-to {
  opacity: 0;
  transform: translateY(6px);
}

@media (prefers-reduced-motion: reduce) {
  .page-transition-enter-active,
  .page-transition-leave-active {
    transition-duration: 0.01ms;
  }

  .page-transition-enter-from,
  .page-transition-leave-to {
    transform: none;
  }
}
</style>
