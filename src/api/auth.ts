import { request } from '@/utils/request'

import type { LoginParams, LoginResult, UserInfo } from './types'

/** 登录 */
export function login(data: LoginParams) {
  return request<LoginResult>({
    url: '/auth/login',
    method: 'post',
    data,
  })
}

/** 获取当前登录用户信息 */
export function getUserInfo() {
  return request<UserInfo>({
    url: '/auth/user-info',
    method: 'get',
  })
}

/** 退出登录 */
export function logout() {
  return request<void>({
    url: '/auth/logout',
    method: 'post',
  })
}
