# 项目使用指南

本文介绍登录和日常开发流程。环境配置见[项目配置指南](/docs/project-config)，组件 API 见[组件使用文档](/docs/components)，后端接口定义见[接口契约](/docs/api-contract)。

## 登录与页面导航

开发环境默认启用 Mock，可使用以下演示账号：

| 用户名 | 密码 |
| --- | --- |
| `admin` | `123456` |

登录后可从侧边栏进入仪表盘、组件演示、接口示例、组件封装、用户/角色/菜单管理和文档中心。顶栏「系统配置」可切换布局、主题色、语言、组件尺寸和加载动画；侧边/混合布局可控制面包屑，所有布局均可控制路由标签。开发环境顶栏还提供 Mock 开关。

用户偏好保存在浏览器本地存储。要清除设置或登录状态，可在浏览器开发者工具中清理本站点的 `localStorage`；常用键包括 `app-settings`、`app-token`、`app-color-scheme` 和 `app-use-mock`。

## 代码目录

| 目录 / 文件 | 用途 |
| --- | --- |
| `src/views/` | 页面视图 |
| `src/components/` | 通用组件与 Pro 业务组件 |
| `src/router/` | 路由及登录、权限守卫 |
| `src/api/` | 按业务模块组织的 API 请求 |
| `src/mock/` | 开发环境 Mock 接口和演示数据 |
| `src/stores/` | Pinia 状态管理，包括用户、权限与系统设置 |
| `src/locales/` | 中文、英文界面文案 |
| `src/utils/request.ts` | Axios 实例、token 注入和统一响应处理 |
| `docs/` | 项目、组件和接口 Markdown 文档 |

## 新增页面与菜单

1. 在 `src/views/` 下创建页面组件。
2. 在 `src/router/index.ts` 的管理布局子路由中注册路由，并设置 `meta.title`、`meta.permission`。`meta.title` 使用 locale key。
3. 在 `src/locales/zh-cn.ts` 和 `src/locales/en.ts` 中补齐菜单标题。
4. 如果开发环境使用 Mock 并需验证角色权限，同时检查 `src/mock/menu.ts` 和 `src/mock/role.ts` 中的菜单节点、权限码及角色授权。

侧边栏从路由配置生成；有 `meta.permission` 的菜单项会按当前用户权限过滤。路由守卫也会在页面进入前校验权限，无权限时跳转到 403 页面。按钮可使用全局 `v-permission` 指令控制显示。

## 新增文档

在 `docs/` 下添加 Markdown 文件，并以一级标题作为文档标题：

```md
# 我的开发文档

这里是文档内容。
```

Vite 会自动收集 `docs/**/*.md`，并生成文档中心子菜单、页面路由和对应权限码，无需手工维护文档路由。文档权限码由相对路径生成，例如 `docs/team/guide.md` 对应 `docs:team:guide`。

## 接入 API 与 Mock

1. 在 `src/api/` 对应业务模块中添加请求方法，复用 `src/utils/request.ts` 的统一实例。
2. 在 `src/api/types.ts` 声明请求参数和响应数据类型。
3. 如果开发时使用 Mock，在 `src/mock/` 中添加对应接口，并在 Mock 初始化处注册。
4. 将真实后端响应与 Mock 统一为 `{ code, message, data }` 格式；接口约定见[接口契约](/docs/api-contract)。

列表请求通常接收 `{ page, pageSize, ...filters }` 并返回 `{ list, total }`，可直接交给 `ProTable` 的 `request` 属性。
GET 请求会经过 TanStack Query 缓存和并发去重；创建、更新或删除数据后，会自动失效相关缓存，下一次查询获取最新结果。ProTable 的显式刷新和搜索会跳过新鲜缓存；直接调用支持该选项的 API（如 `getUserList(params, { force: true })`）也可强制重新请求。

## 表单与表格开发

- 使用 `ProForm` 时，通过 schema 描述字段，并使用 `v-model` 绑定表单数据。
- 使用 `ProTable` 时，通过 `columns` 描述列、通过 `request` 提供分页请求；跨页选择需要稳定且唯一的 `rowKey`。
- `ProDialog` 可搭配表单实现新增和编辑，`ProDescriptions` 可展示详情。
- 远程选项可以使用 `ProRemoteSelect` 或 `ProTableSelect`。

完整示例和属性说明见[组件使用文档](/docs/components)，已有业务页面可参考 `src/views/ProDemoView.vue` 与 `src/views/system/`。

## 检查与构建

```sh
pnpm exec eslint .
pnpm exec oxlint .
pnpm run type-check
pnpm run build
```

`pnpm lint` 会启用 lint 自动修复；只检查时使用上面的 `pnpm exec` 命令。
