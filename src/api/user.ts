import { request, type RequestOptions } from '@/utils/request'

import type { PageQuery, PageResult, UserItem } from './types'

/** 用户列表（分页 + 关键词） */
export function getUserList(params: PageQuery, options?: RequestOptions) {
  return request<PageResult<UserItem>>({
    url: '/users',
    method: 'get',
    params,
  }, options)
}

/** 新增用户 */
export function createUser(data: Partial<UserItem>) {
  return request<UserItem>({
    url: '/users',
    method: 'post',
    data,
  })
}

/** 更新用户 */
export function updateUser(id: number, data: Partial<UserItem>) {
  return request<UserItem>({
    url: `/users/${id}`,
    method: 'put',
    data,
  })
}

/** 删除用户 */
export function deleteUser(id: number) {
  return request<void>({
    url: `/users/${id}`,
    method: 'delete',
  })
}
