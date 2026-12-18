import { ref } from 'vue'
import { defineStore } from 'pinia'

import { getUserPermissions } from '@/api/permission'
import { invalidateApiQueries } from '@/query/client'

/** 超级权限：拥有该标识即视为拥有全部权限 */
export const ALL_PERMISSION = '*:*:*'

export const usePermissionStore = defineStore('permission', () => {
  const codes = ref<string[]>([])
  const loaded = ref(false)

  /** 拉取当前用户权限码（已拉取过则直接返回，force 可强制刷新） */
  async function fetchPermissions(force = false) {
    if (loaded.value && !force) return codes.value
    if (force) await invalidateApiQueries('auth')
    const res = await getUserPermissions()
    codes.value = res
    loaded.value = true
    return codes.value
  }

  /**
   * 是否拥有权限：传数组时命中任一即可；
   * 不传或传空数组视为不需要权限，直接放行
   */
  function hasPermission(value?: string | string[]) {
    if (!value) return true
    const required = Array.isArray(value) ? value : [value]
    if (!required.length) return true
    if (codes.value.includes(ALL_PERMISSION)) return true
    return required.some((code) => codes.value.includes(code))
  }

  /** 清空权限（退出登录 / token 失效时调用） */
  function reset() {
    codes.value = []
    loaded.value = false
  }

  return { codes, loaded, fetchPermissions, hasPermission, reset }
})
