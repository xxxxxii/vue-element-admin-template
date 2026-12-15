import type { Router } from 'vue-router'

import { usePermissionStore } from '@/stores/permission'
import { useUserStore } from '@/stores/user'

/** 免登录白名单 */
const WHITE_LIST = ['/login']

export function setupRouterGuard(router: Router): void {
  // 用返回值控制导航（vue-router 5 已弃用 next 回调）
  router.beforeEach(async (to) => {
    const userStore = useUserStore()

    // 白名单页面直接放行；已登录用户访问登录页则跳回首页
    if (WHITE_LIST.includes(to.path)) {
      if (to.path === '/login' && userStore.isLoggedIn) {
        return '/dashboard'
      }
      return true
    }

    // 未登录：跳转到登录页，并携带来源地址以便登录后回跳
    if (!userStore.token) {
      return { path: '/login', query: { redirect: to.fullPath } }
    }

    // 已登录但用户信息缺失（如刷新页面），拉取一次
    if (!userStore.userInfo) {
      try {
        await userStore.fetchUserInfo()
      } catch {
        userStore.resetState()
        return { path: '/login', query: { redirect: to.fullPath } }
      }
    }

    // 权限码需在页面渲染前就绪，否则 v-permission 会误移除按钮
    const permissionStore = usePermissionStore()
    try {
      await permissionStore.fetchPermissions()
    } catch {
      // 拉取失败按无权限处理，不阻断导航（错误已由请求拦截器提示）
    }

    // 路由级权限：无权限的页面统一跳 403
    const required = to.meta?.permission as string | undefined
    if (required && !permissionStore.hasPermission(required)) {
      return { path: '/403' }
    }

    return true
  })
}
