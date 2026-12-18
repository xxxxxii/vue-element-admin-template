<script setup lang="ts">
import { computed } from 'vue'
import type { RouteRecordRaw } from 'vue-router'

import { useI18n } from '@/locales'

const props = defineProps<{
  item: RouteRecordRaw
}>()

const { t } = useI18n()
const title = computed(() => t(props.item.meta?.title ?? ''))

/** 过滤掉 meta.hidden 的子路由 */
const visibleChildren = computed(() => (props.item.children ?? []).filter((c) => !c.meta?.hidden))

/**
 * 当父级仅有一个可见子路由且未设置 alwaysShow 时，
 * 不渲染 el-sub-menu，直接把该子路由扁平为菜单项（vue-element-admin 经典行为）
 */
const singleChild = computed<RouteRecordRaw | null>(() => {
  if (visibleChildren.value.length === 1 && props.item.meta?.alwaysShow !== true) {
    return visibleChildren.value[0] ?? null
  }
  return null
})

const singleChildTitle = computed(() =>
  t(singleChild.value?.meta?.title || props.item.meta?.title || ''),
)

/** 是否需要渲染为可展开的子菜单 */
const isSubMenu = computed(
  () => visibleChildren.value.length > 1 || props.item.meta?.alwaysShow === true,
)
</script>

<template>
  <!-- 多级菜单：递归渲染子项 -->
  <el-sub-menu v-if="isSubMenu" :index="item.path">
    <template #title>
      <el-icon v-if="item.meta?.icon">
        <component :is="item.meta?.icon" />
      </el-icon>
      <span class="sidebar-item__label" :title="title">{{ title }}</span>
    </template>
    <SidebarItem v-for="child in visibleChildren" :key="child.path" :item="child" />
  </el-sub-menu>

  <!-- 单个可见子路由：扁平为菜单项，优先展示子项信息 -->
  <el-menu-item v-else-if="singleChild" :index="singleChild.path">
    <el-icon v-if="singleChild.meta?.icon || item.meta?.icon">
      <component :is="singleChild.meta?.icon || item.meta?.icon" />
    </el-icon>
    <template #title>
      <span class="sidebar-item__label" :title="singleChildTitle">{{ singleChildTitle }}</span>
    </template>
  </el-menu-item>

  <!-- 叶子菜单 -->
  <el-menu-item v-else :index="item.path">
    <el-icon v-if="item.meta?.icon">
      <component :is="item.meta?.icon" />
    </el-icon>
    <template #title>
      <span class="sidebar-item__label" :title="title">{{ title }}</span>
    </template>
  </el-menu-item>
</template>

<style scoped>
.sidebar-item__label {
  display: block;
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
