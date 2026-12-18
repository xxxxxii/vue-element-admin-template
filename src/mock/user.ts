import type { ApiResult } from '@/utils/request'
import type { PageQuery, UserItem } from '@/api/types'

import { withMockDelay } from './utils'

const ok = <T>(data: T): ApiResult<T> => ({ code: 0, message: 'ok', data })

const seed: UserItem[] = [
  {
    id: 1,
    name: '张三',
    email: 'zhangsan@example.com',
    roles: ['管理员'],
    status: 1,
    createdAt: '2024-05-01',
  },
  {
    id: 2,
    name: '李四',
    email: 'lisi@example.com',
    roles: ['编辑', '访客'],
    status: 1,
    createdAt: '2024-05-03',
  },
  {
    id: 3,
    name: '王五',
    email: 'wangwu@example.com',
    roles: ['访客'],
    status: 0,
    createdAt: '2024-05-06',
  },
  {
    id: 4,
    name: '赵六',
    email: 'zhaoliu@example.com',
    roles: ['编辑'],
    status: 1,
    createdAt: '2024-05-08',
  },
  {
    id: 5,
    name: '钱七',
    email: 'qianqi@example.com',
    roles: ['管理员', '审计员'],
    status: 1,
    createdAt: '2024-05-10',
  },
  {
    id: 6,
    name: '孙八',
    email: 'sunba@example.com',
    roles: ['访客'],
    status: 0,
    createdAt: '2024-05-12',
  },
  {
    id: 7,
    name: '周九',
    email: 'zhoujiu@example.com',
    roles: ['编辑'],
    status: 1,
    createdAt: '2024-05-14',
  },
  {
    id: 8,
    name: '吴十',
    email: 'wushi@example.com',
    roles: ['访客'],
    status: 1,
    createdAt: '2024-05-16',
  },
  {
    id: 9,
    name: '郑十一',
    email: 'zheng11@example.com',
    roles: ['管理员'],
    status: 1,
    createdAt: '2024-05-18',
  },
  {
    id: 10,
    name: '王十二',
    email: 'wang12@example.com',
    roles: ['编辑'],
    status: 0,
    createdAt: '2024-05-20',
  },
  {
    id: 11,
    name: '冯十三',
    email: 'feng13@example.com',
    roles: ['访客'],
    status: 1,
    createdAt: '2024-05-22',
  },
  {
    id: 12,
    name: '陈十四',
    email: 'chen14@example.com',
    roles: ['编辑'],
    status: 1,
    createdAt: '2024-05-24',
  },
]

let users: UserItem[] = [...seed]
let seq = users.length

export async function handleUserMock(request: Request): Promise<ApiResult | null> {
  const { pathname, searchParams } = new URL(request.url)

  if (request.method === 'GET' && pathname.endsWith('/users')) {
    const params = searchParams
    const page = Number(params.get('page') || 1)
    const pageSize = Number(params.get('pageSize') || 10)
    const keyword = params.get('keyword') || ''
    const role = params.get('role') || ''
    const statusValue = params.get('status') || ''
    const status: PageQuery['status'] = statusValue === '' ? '' : Number(statusValue)
    let filtered = users
    if (keyword) {
      filtered = filtered.filter((u) => u.name.includes(keyword) || u.email.includes(keyword))
    }
    if (role) {
      filtered = filtered.filter((u) => u.roles.includes(role))
    }
    if (status !== '' && status !== undefined) {
      filtered = filtered.filter((u) => u.status === status)
    }
    const start = (page - 1) * pageSize
    const list = filtered.slice(start, start + pageSize)
    return withMockDelay(ok({ list, total: filtered.length }))
  }

  // 新增
  if (request.method === 'POST' && pathname.endsWith('/users')) {
    const body = (await request.json()) as Partial<UserItem>
    const item: UserItem = {
      id: ++seq,
      name: body.name || '新用户',
      email: body.email || '',
      roles: body.roles?.length ? body.roles : ['访客'],
      status: body.status ?? 1,
      createdAt: new Date().toISOString().slice(0, 10),
    }
    users.unshift(item)
    return withMockDelay(ok(item))
  }

  // 更新
  const id = Number(pathname.match(/\/users\/(\d+)$/)?.[1])
  if (request.method === 'PUT' && id) {
    const body = (await request.json()) as Partial<UserItem>
    users = users.map((u) =>
      u.id === id ? { ...u, ...body, roles: body.roles ?? u.roles } : u,
    )
    return withMockDelay(ok(users.find((u) => u.id === id) as UserItem))
  }

  // 删除
  if (request.method === 'DELETE' && id) {
    users = users.filter((u) => u.id !== id)
    return withMockDelay(ok(null))
  }

  return null
}
