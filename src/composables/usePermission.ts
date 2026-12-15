import { storeToRefs } from 'pinia'

import { usePermissionStore } from '@/stores/permission'

/** 组合式权限判断：适合在脚本中控制逻辑（模板里优先用 v-permission） */
export function usePermission() {
  const store = usePermissionStore()
  const { codes } = storeToRefs(store)

  return {
    /** 当前用户权限码 */
    permissions: codes,
    /** hasPermission('system:user:create') / hasPermission(['a', 'b']) */
    hasPermission: (value: string | string[]) => store.hasPermission(value),
  }
}
