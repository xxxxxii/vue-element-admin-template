import { request } from '@/utils/request'

/** 当前登录用户的权限标识集合（按钮/接口级权限码） */
export function getUserPermissions() {
  return request<string[]>({
    url: '/auth/permissions',
    method: 'get',
  })
}
