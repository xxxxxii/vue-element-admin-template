import type { Directive } from 'vue'

import { usePermissionStore } from '@/stores/permission'

/**
 * 按钮权限指令：
 * v-permission="'system:user:create'"       单个权限码
 * v-permission="['a', 'b']"                 任一命中即可
 * 无权限时直接从 DOM 移除元素，而不是隐藏样式，避免被绕过。
 */
export const permission: Directive<HTMLElement, string | string[]> = {
  mounted(el, binding) {
    const store = usePermissionStore()
    if (!store.hasPermission(binding.value)) {
      el.parentNode?.removeChild(el)
    }
  },
}
