import MockAdapter from 'axios-mock-adapter'

import { service } from '@/utils/request'

import { setupAuthMock } from './auth'
import { setupMenuMock } from './menu'
import { setupRoleMock } from './role'
import { setupUserMock } from './user'

let mockInstance: MockAdapter | null = null

/** 当前是否启用了 mock 拦截 */
export function isMockEnabled(): boolean {
  return mockInstance !== null
}

/** 启用 mock（重复调用安全，已启用则跳过） */
export function enableMock(): void {
  if (mockInstance) return
  mockInstance = new MockAdapter(service, { delayResponse: 400 })
  setupAuthMock(mockInstance)
  setupUserMock(mockInstance)
  setupRoleMock(mockInstance)
  setupMenuMock(mockInstance)
}

/** 关闭 mock，恢复 axios 真实请求 */
export function disableMock(): void {
  mockInstance?.restore()
  mockInstance = null
}

/** 初始化启用（供 main.ts 按环境变量调用） */
export function setupMock(): void {
  enableMock()
}
