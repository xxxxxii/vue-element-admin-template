import type { ApiResult } from '@/utils/request'

import { handleAuthMock } from './auth'
import { handleBigScreenMock } from './big-screen'
import { handleMenuMock } from './menu'
import { handleRoleMock } from './role'
import { handleUserMock } from './user'

const mockHandlers = [
  handleAuthMock,
  handleUserMock,
  handleRoleMock,
  handleMenuMock,
  handleBigScreenMock,
]

export async function handleMockRequest(request: Request): Promise<ApiResult | null> {
  for (const handler of mockHandlers) {
    const result = await handler(request)
    if (result) return result
  }
  return null
}
