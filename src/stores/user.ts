import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import { getUserInfo, login as loginApi, logout as logoutApi } from '@/api/auth'
import { queryClient } from '@/query/client'
import { getToken, removeToken, setToken } from '@/utils/auth'
import { usePermissionStore } from './permission'
import type { LoginParams, UserInfo } from '@/api/types'

export const useUserStore = defineStore('user', () => {
  const token = ref<string | null>(getToken())
  const userInfo = ref<UserInfo | null>(null)

  const isLoggedIn = computed(() => !!token.value)

  /** 登录并持久化 token 与用户信息 */
  async function login(params: LoginParams) {
    const res = await loginApi(params)
    queryClient.clear()
    token.value = res.token
    userInfo.value = res.userInfo
    setToken(res.token)
  }

  /** 拉取当前用户信息（已有时直接返回，避免重复请求） */
  async function fetchUserInfo() {
    if (userInfo.value) return userInfo.value
    const info = await getUserInfo()
    userInfo.value = info
    return info
  }

  /** 退出登录：调用后端登出并清空本地状态 */
  async function logout() {
    try {
      await logoutApi()
    } catch {
      // 忽略后端登出失败，仍清空本地状态
    }
    resetState()
  }

  /** 清空本地登录状态（token 失效 / 401 时调用） */
  function resetState() {
    token.value = null
    userInfo.value = null
    queryClient.clear()
    removeToken()
    // 一并清空权限码，避免切换账号后沿用上一个账号的权限
    usePermissionStore().reset()
  }

  return { token, userInfo, isLoggedIn, login, fetchUserInfo, logout, resetState }
})
