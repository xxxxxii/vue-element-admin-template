# 接口契约（Backend API Contract）

开发环境的 Vite 中间件会为带 `X-Use-Mock: true` 请求提供 Mock 响应（逻辑位于 `src/mock/`）；本文件以 Mock 的实际行为为基线整理契约，后端按此实现即可直接替换。

## 1. 通用约定

| 项 | 约定 |
| --- | --- |
| Base URL | `import.meta.env.VITE_API_BASE_URL`，默认 `/api` |
| 请求头 | `Authorization: Bearer <token>`（登录后自动附加） |
| 超时 | 15s |
| 数据格式 | JSON |

### 统一响应结构

```json
{ "code": 0, "message": "ok", "data": {} }
```

- `code === 0`（或 `200`）视为成功，`data` 由前端直接取用
- 非 0 时前端统一弹出 `message`；`code === 401` 会清除 token 并跳转登录页
- HTTP 非 2xx 时前端弹 `error.response.data.message` 或通用网络异常提示

### 业务错误码

| code | 场景 |
| --- | --- |
| 0 / 200 | 成功 |
| 401 | token 失效 / 未授权 |
| 1001 | 用户名或密码错误 |
| 1002 | 角色编码已存在 |
| 1003 | 路由地址已存在 |
| 1004 | 上级菜单非法（选自己或自己的子级） |
| 1005 | 节点下存在子级，不可删除 |
| 1006 | 按钮权限校验失败（必须挂在菜单下 / 必须填写权限标识 / 按钮不能有子级 / 按钮下不能再加子级） |
| 1009 | 权限标识已存在 |

## 2. 数据结构

```ts
// 用户
interface UserItem {
  id: number
  name: string
  email: string
  roles: string[] // 角色名称集合，一个用户可分配多个角色
  status: number // 1 启用 / 0 禁用
  createdAt: string // YYYY-MM-DD
}

// 角色
interface RoleItem {
  id: number
  name: string
  code: string // 唯一，字母开头，可含数字/下划线
  description: string
  status: number
  menuIds: number[] // 已授权的菜单/按钮节点 id（完全勾选的节点）
  createdAt: string
}

// 菜单（树形）
interface MenuItem {
  id: number
  parentId: number // 0 表示顶级
  title: string
  path: string // 按钮类型为空
  icon: string // Element Plus 图标名
  permission: string // 权限标识，按钮必填；菜单可选，如 system:user
  type: 'catalog' | 'menu' | 'button' // 目录 / 菜单 / 按钮
  sort: number
  status: number
  children?: MenuItem[] // 查询接口返回树时携带
}
```

## 3. 认证

### POST /auth/login

入参：`{ "username": "admin", "password": "123456" }`

出参 `data`：

```json
{
  "token": "string",
  "userInfo": { "id": 1, "username": "admin", "nickname": "管理员", "avatar": "", "roles": ["admin"] }
}
```

### GET /auth/user-info

出参 `data`：`UserInfo`（同上）。

### GET /auth/permissions

出参 `data`：`string[]` 权限码集合。

派生规则（mock 现状）：

1. 用户 `roles` 含 `admin` → 返回所有启用节点的 `permission`（菜单级 + 按钮级）
2. 否则取其所有启用角色 `menuIds` 的并集，返回这些节点上非空的 `permission`
3. 前端若收到 `*:*:*` 视为拥有全部权限

> 前端依赖该接口做按钮级（`v-permission`）与路由级（`meta.permission`）鉴权，必须在页面渲染前返回。

### POST /auth/logout

出参 `data`: `null`。

## 4. 用户

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/users` | 分页列表 |
| POST | `/users` | 新增 |
| PUT | `/users/:id` | 更新（支持只传部分字段） |
| DELETE | `/users/:id` | 删除 |

列表入参（query）：`page`、`pageSize`、`keyword`（匹配姓名/邮箱）、`role`（用户 roles 包含该角色）、`status`（1/0，为空不过滤）。

列表出参 `data`：`{ "list": UserItem[], "total": number }`

新增：未传 `roles` 时默认 `["访客"]`；`id`、`createdAt` 由服务端生成。
更新：`roles` 缺省时保留原值（「分配角色」只需传 `{ roles: [...] }`）。

## 5. 角色

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/roles` | 分页列表（`keyword` 匹配名称/编码，`status`） |
| POST | `/roles` | 新增 |
| PUT | `/roles/:id` | 更新 |
| DELETE | `/roles/:id` | 删除 |

新增/更新校验：`code` 唯一（重复返回 1002）。

**新角色默认权限**：由前端在创建时显式传 `menuIds`（默认首页节点，见 `src/api/role.ts` 的 `DEFAULT_ROLE_MENU_IDS`），服务端仅校验与落库，不需要自行兜底。若后端菜单 id 不稳定，建议后端提供按 `path` 查询节点 id 的接口供前端取默认值。

**分配权限**：复用 `PUT /roles/:id`，请求体 `{ "menuIds": [1, 21, 211] }`。`menuIds` 为权限树中「完全勾选」的节点集合，父级半选状态由前端按子级推导，不落库。

## 6. 菜单

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/menus` | 树形列表（不分页，返回 `children` 嵌套） |
| POST | `/menus` | 新增 |
| PUT | `/menus/:id` | 更新 |
| DELETE | `/menus/:id` | 删除 |

列表入参（query）：`keyword`（匹配 `title` / `path` / `permission`，命中节点保留其父级链）、`status`。

校验规则：

| 规则 | 错误码 |
| --- | --- |
| `permission` 非空时全局唯一 | 1009 |
| `path`（非按钮）非空时全局唯一 | 1003 |
| 按钮必须有 `parentId`（不能做顶级） | 1006 |
| 按钮必须填写 `permission` | 1006 |
| 按钮不能有子级；把已有子级的节点改为按钮时拒绝 | 1006 |
| 按钮节点下不能再添加子级 | 1006 |
| 上级菜单不能选自己或自己的子级 | 1004 |
| 存在子级时禁止删除 | 1005 |

按钮类型落库时 `path`、`icon` 强制为空。

## 7. 前端切换真实后端

1. `.env.development` 设置 `VITE_USE_MOCK=false`，`VITE_API_BASE_URL` 指向后端地址（或保持 `/api` 并在 `vite.config.ts` 配置 `server.proxy`）
2. 后端响应必须符合统一结构 `{ code, message, data }`，否则请求拦截器会报错
3. 登录、权限、菜单、角色、用户五类接口路径与字段按上文对齐即可，无需改动页面代码
