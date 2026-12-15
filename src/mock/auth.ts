import type { default as MockAdapter } from 'axios-mock-adapter'

import type { ApiResult } from '@/utils/request'
import type { LoginResult, UserInfo } from '@/api/types'

import { getPermissionsByRoles } from './role'

const ok = <T>(data: T): ApiResult<T> => ({ code: 0, message: 'ok', data })

const mockUser: UserInfo = {
  id: 1,
  username: 'admin',
  nickname: '管理员',
  avatar: '',
  roles: ['admin'],
}

export function setupAuthMock(mock: MockAdapter): void {
  // 登录：admin / 123456
  mock.onPost('/auth/login').reply((config) => {
    const { username, password } = JSON.parse(config.data) as {
      username: string
      password: string
    }
    if (username === 'admin' && password === '123456') {
      const result: LoginResult = {
        token: `mock-token-${Date.now()}`,
        userInfo: mockUser,
      }
      return [200, ok(result)]
    }
    return [200, { code: 1001, message: '用户名或密码错误', data: null }]
  })

  // 当前用户信息
  mock.onGet('/auth/user-info').reply(() => [200, ok(mockUser)])

  // 当前用户权限码：按用户角色关联的菜单/按钮授权派生
  mock.onGet('/auth/permissions').reply(() => [200, ok(getPermissionsByRoles(mockUser.roles))])

  // 退出登录
  mock.onPost('/auth/logout').reply(() => [200, ok(null)])
}
