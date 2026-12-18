import { request, type RequestOptions } from '@/utils/request'

import type { PageResult, RoleItem, RoleQuery } from './types'

/**
 * 新角色的默认授权节点（首页/仪表盘）。
 * menuIds 依赖后端的菜单 id，接入真实后端时需与后端菜单数据对齐：
 * 若后端菜单 id 不稳定，建议后端额外提供「按 path 查询节点 id」或在创建角色时兜底默认授权。
 */
export const DEFAULT_ROLE_MENU_IDS = [1]

/** 角色列表（分页 + 关键词 / 状态） */
export function getRoleList(params: RoleQuery, options?: RequestOptions) {
  return request<PageResult<RoleItem>>({
    url: '/roles',
    method: 'get',
    params,
  }, options)
}

/** 全部启用角色（用于用户管理的角色下拉，不分页） */
export async function getAllRoles(options?: RequestOptions) {
  const res = await getRoleList({ page: 1, pageSize: 100, status: 1 }, options)
  return res.list
}

/** 新增角色 */
export function createRole(data: Partial<RoleItem>) {
  return request<RoleItem>({
    url: '/roles',
    method: 'post',
    data,
  })
}

/** 更新角色 */
export function updateRole(id: number, data: Partial<RoleItem>) {
  return request<RoleItem>({
    url: `/roles/${id}`,
    method: 'put',
    data,
  })
}

/** 删除角色 */
export function deleteRole(id: number) {
  return request<void>({
    url: `/roles/${id}`,
    method: 'delete',
  })
}
