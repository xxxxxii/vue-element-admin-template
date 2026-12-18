import type { ApiResult } from '@/utils/request'
import type { LoginResult, UserInfo } from '@/api/types'

import { getPermissionsByRoles } from './role'
import { withMockDelay } from './utils'

const ok = <T>(data: T): ApiResult<T> => ({ code: 0, message: 'ok', data })

const mockUser: UserInfo = {
  id: 1,
  username: 'admin',
  nickname: '管理员',
  avatar: '',
  roles: ['admin'],
}

export async function handleAuthMock(request: Request): Promise<ApiResult | null> {
  const { pathname } = new URL(request.url)

  if (request.method === 'POST' && pathname.endsWith('/auth/login')) {
    const { username, password } = (await request.json()) as {
      username: string
      password: string
    }
    if (username === 'admin' && password === '123456') {
      const result: LoginResult = {
        token: `mock-token-${Date.now()}`,
        userInfo: mockUser,
      }
      return withMockDelay(ok(result))
    }
    return withMockDelay({ code: 1001, message: '用户名或密码错误', data: null })
  }

  if (request.method === 'GET' && pathname.endsWith('/auth/user-info')) {
    return withMockDelay(ok(mockUser))
  }

  if (request.method === 'GET' && pathname.endsWith('/auth/permissions')) {
    return withMockDelay(ok(getPermissionsByRoles(mockUser.roles)))
  }

  if (request.method === 'POST' && pathname.endsWith('/auth/logout')) {
    return withMockDelay(ok(null))
  }

  return null
}
