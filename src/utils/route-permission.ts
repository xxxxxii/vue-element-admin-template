import type { RouteRecordRaw } from 'vue-router'

import { usePermissionStore } from '@/stores/permission'

/**
 * 递归过滤无权限路由，用于生成侧边菜单：
 * 1. meta.hidden 的路由不展示
 * 2. meta.permission 存在但当前用户无该权限时不展示
 * 3. 分组（有 children）下所有子路由都不可见时，整组隐藏
 */
export function filterRoutesByPermission(routes: RouteRecordRaw[]): RouteRecordRaw[] {
  const permissionStore = usePermissionStore()
  const result: RouteRecordRaw[] = []

  routes.forEach((route) => {
    if (route.meta?.hidden) return

    const required = route.meta?.permission as string | undefined
    if (required && !permissionStore.hasPermission(required)) return

    const children = route.children ? filterRoutesByPermission(route.children) : undefined
    if (route.children?.length && !children?.length) return

    result.push(children ? { ...route, children } : route)
  })

  return result
}
