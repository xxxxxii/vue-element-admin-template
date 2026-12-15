/** 分页查询参数 */
export interface PageQuery {
  page: number
  pageSize: number
  keyword?: string
  role?: string
  status?: number | ''
}

/** 分页返回结果 */
export interface PageResult<T> {
  list: T[]
  total: number
}

/** 用户实体 */
export interface UserItem {
  id: number
  name: string
  email: string
  /** 用户拥有的角色名称集合（一个用户可分配多个角色） */
  roles: string[]
  status: number
  createdAt: string
}

/** 角色实体 */
export interface RoleItem {
  id: number
  name: string
  code: string
  description: string
  status: number
  /** 已授权的菜单/按钮节点 id 集合 */
  menuIds: number[]
  createdAt: string
}

/** 角色分页查询参数 */
export type RoleQuery = PageQuery

/** 菜单类型：目录 / 菜单 / 按钮 */
export type MenuType = 'catalog' | 'menu' | 'button'

/** 菜单实体（树形结构，children 为子级） */
export interface MenuItem {
  id: number
  parentId: number
  title: string
  path: string
  icon: string
  /** 权限标识，如 system:user:create；按钮类型必填，其余类型可为空 */
  permission: string
  type: MenuType
  sort: number
  status: number
  children?: MenuItem[]
}

/** 菜单查询参数（树形数据不分页） */
export interface MenuQuery {
  keyword?: string
  status?: number | ''
}

/** 登录参数 */
export interface LoginParams {
  username: string
  password: string
}

/** 当前登录用户信息 */
export interface UserInfo {
  id: number
  username: string
  nickname: string
  avatar: string
  roles: string[]
}

/** 登录返回结果 */
export interface LoginResult {
  token: string
  userInfo: UserInfo
}
