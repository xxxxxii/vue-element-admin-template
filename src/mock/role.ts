import type { ApiResult } from '@/utils/request'
import type { RoleItem, RoleQuery } from '@/api/types'

import { getAllPermissions, getPermissionsByMenuIds } from './menu'
import { withMockDelay } from './utils'

const ok = <T>(data: T): ApiResult<T> => ({ code: 0, message: 'ok', data })

/** 全部菜单/按钮节点 id（管理员默认全量授权） */
const ALL_MENU_IDS = [
  1, 2, 21, 211, 212, 213, 214, 22, 221, 222, 223, 224, 23, 231, 232, 233, 3, 31, 311, 312, 32, 4,
  5, 6, 7, 10, 101, 102,
]

const seed: RoleItem[] = [
  {
    id: 1,
    name: '管理员',
    code: 'admin',
    description: '拥有系统全部权限',
    status: 1,
    menuIds: ALL_MENU_IDS,
    createdAt: '2024-04-01',
  },
  {
    id: 2,
    name: '编辑',
    code: 'editor',
    description: '可维护用户数据与嵌套菜单，不可管理角色与菜单',
    status: 1,
    menuIds: [1, 21, 211, 212, 213, 214, 3, 31, 311, 312, 32],
    createdAt: '2024-04-03',
  },
  {
    id: 3,
    name: '访客',
    code: 'guest',
    description: '仅可查看首页',
    status: 1,
    menuIds: [1],
    createdAt: '2024-04-06',
  },
  {
    id: 4,
    name: '审计员',
    code: 'auditor',
    description: '仅可查看首页（示例）',
    status: 1,
    menuIds: [1],
    createdAt: '2024-04-09',
  },
  {
    id: 5,
    name: '运维',
    code: 'ops',
    description: '负责部署与监控（历史角色）',
    status: 0,
    menuIds: [1],
    createdAt: '2024-04-12',
  },
]

let roles: RoleItem[] = [...seed]
let seq = roles.length

/**
 * 按角色编码派生权限码：
 * 管理员为超级管理员，始终拥有全部按钮权限（新增菜单后无需再次授权）；
 * 其余角色取已授权菜单节点上的权限标识。
 */
export function getPermissionsByRoles(codes: string[]): string[] {
  if (codes.includes('admin')) return getAllPermissions()
  const ids = new Set<number>()
  roles
    .filter((r) => codes.includes(r.code) && r.status === 1)
    .forEach((r) => (r.menuIds ?? []).forEach((id) => ids.add(id)))
  return getPermissionsByMenuIds([...ids])
}

export async function handleRoleMock(request: Request): Promise<ApiResult | null> {
  const { pathname, searchParams } = new URL(request.url)

  if (request.method === 'GET' && pathname.endsWith('/roles')) {
    const params = searchParams
    const page = Number(params.get('page') || 1)
    const pageSize = Number(params.get('pageSize') || 10)
    const keyword = params.get('keyword') || ''
    const statusValue = params.get('status') || ''
    const status: RoleQuery['status'] = statusValue === '' ? '' : Number(statusValue)
    let filtered = roles
    if (keyword) {
      filtered = filtered.filter((r) => r.name.includes(keyword) || r.code.includes(keyword))
    }
    if (status !== '' && status !== undefined) {
      filtered = filtered.filter((r) => r.status === status)
    }
    const start = (page - 1) * pageSize
    const list = filtered.slice(start, start + pageSize)
    return withMockDelay(ok({ list, total: filtered.length }))
  }

  // 新增
  if (request.method === 'POST' && pathname.endsWith('/roles')) {
    const body = (await request.json()) as Partial<RoleItem>
    if (body.code && roles.some((r) => r.code === body.code)) {
      return withMockDelay({ code: 1002, message: `角色编码「${body.code}」已存在`, data: null })
    }
    const item: RoleItem = {
      id: ++seq,
      name: body.name || '新角色',
      code: body.code || `role_${seq}`,
      description: body.description || '',
      status: body.status ?? 1,
      menuIds: body.menuIds ?? [],
      createdAt: new Date().toISOString().slice(0, 10),
    }
    roles.unshift(item)
    return withMockDelay(ok(item))
  }

  // 更新（同时支持保存权限：body.menuIds）
  const id = Number(pathname.match(/\/roles\/(\d+)$/)?.[1])
  if (request.method === 'PUT' && id) {
    const body = (await request.json()) as Partial<RoleItem>
    if (body.code && roles.some((r) => r.code === body.code && r.id !== id)) {
      return withMockDelay({ code: 1002, message: `角色编码「${body.code}」已存在`, data: null })
    }
    roles = roles.map((r) =>
      r.id === id ? { ...r, ...body, menuIds: body.menuIds ?? r.menuIds } : r,
    )
    return withMockDelay(ok(roles.find((r) => r.id === id) as RoleItem))
  }

  // 删除
  if (request.method === 'DELETE' && id) {
    roles = roles.filter((r) => r.id !== id)
    return withMockDelay(ok(null))
  }

  return null
}
