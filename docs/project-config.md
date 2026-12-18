# 项目配置指南

本文介绍项目运行环境、环境变量、Mock、接口地址、构建脚本及部署注意事项。开发流程见[项目使用指南](/docs/usage)，接口格式见[接口契约](/docs/api-contract)。

## 运行环境

- Node.js：`^22.18.0` 或 `>=24.12.0`（以 `package.json` 的 `engines` 为准）。
- 包管理器：pnpm；仓库使用 `pnpm-lock.yaml` 锁定依赖。
- TypeScript：项目将 TypeScript 解析到 `typescript-native-bridge`，命令行类型检查通过 `vue-tsc` 执行。

安装依赖并启动开发服务器：

```sh
pnpm install
pnpm dev
```

## 环境变量

Vite 会在构建时读取根目录下对应 mode 的 `.env` 文件。客户端可访问的自定义变量必须以 `VITE_` 开头；这些值会进入前端构建产物，不要在其中存放密钥或其他服务端凭据。

| 变量 | 开发环境 | 生产环境 | 用途 |
| --- | --- | --- | --- |
| `VITE_USE_MOCK` | `true` | `false` | 是否默认启用 Mock。生产环境始终禁用 Mock。 |
| `VITE_API_BASE_URL` | `/api` | `/api` | Axios 请求的 API base URL；可按后端部署地址修改。 |

配置位置：

- 开发环境：`.env.development`
- 生产环境：`.env.production`

环境变量在启动或构建时读取，修改后需重启开发服务器或重新构建。

### Mock 开关

开发环境默认启用 Mock。Mock 模式下，Axios 仍会向 `/api` 发起真实浏览器 HTTP 请求，并附加 `X-Use-Mock: true`；Vite 开发服务器中间件接收请求并返回模拟响应，因此请求会显示在开发者工具的 Network 面板中。生产构建不会注册此中间件。登录后也可使用顶栏的 Mock 开关切换模式；运行时偏好写入浏览器 `localStorage` 的 `app-use-mock`，并优先于 `VITE_USE_MOCK`。切换后刷新或重新查询即可应用新模式。

生产构建不会启用 Mock，也不会显示运行时 Mock 开关。连接真实后端时，将 `VITE_USE_MOCK` 设为 `false`，并设置可从浏览器访问的 `VITE_API_BASE_URL`。

## 接口地址与请求行为

Axios 请求封装位于 `src/utils/request.ts`，缓存策略由 `src/query/client.ts` 中的 TanStack Query 管理：

- GET 请求按 URL 和参数缓存 15 秒，并自动合并相同请求；未使用期间最多保留 5 分钟。
- ProTable 的显式刷新和搜索会绕过新鲜缓存；直接调用支持该选项的 API（如 `getUserList(params, { force: true })`）也可强制重新请求。
- POST、PUT、DELETE 成功后失效相关资源缓存；菜单和角色变更也会同步失效依赖的权限缓存。
- 登录、退出或收到 401 时清除缓存，避免不同登录状态间复用数据。
- 默认 API base URL 为 `/api`，超时时间为 15 秒。
- 登录后自动添加 `Authorization: Bearer <token>` 请求头。
- 成功响应按统一响应结构解包，业务错误统一提示；二进制 `blob` 响应直接返回。

Vite 配置目前没有设置开发服务器代理。若后端与前端开发服务器不同源，可将 `VITE_API_BASE_URL` 配置为完整后端地址并处理 CORS，或在 `vite.config.ts` 中为 `/api` 配置代理。生产部署可由反向代理将 `/api` 转发到后端。

响应结构、错误码和各接口字段详见[接口契约](/docs/api-contract)。

## 前端工程配置

- `@` 路径别名指向 `src/`，配置位于 `vite.config.ts` 与 `tsconfig.app.json`。
- Vue、Vue Router、VueUse 和 Element Plus 组件支持自动导入；相关类型声明由 Vite 插件生成至 `src/auto-imports.d.ts` 与 `src/components.d.ts`。
- Element Plus 全局样式、暗色变量及项目设计令牌在 `src/main.ts`、`src/assets/main.css` 和 `src/assets/base.css` 中配置。
- 布局、语言、组件尺寸、面包屑/路由标签显示状态和加载动画设置保存在浏览器 `localStorage` 的 `app-settings` 中；登录 token 使用 `app-token`。
- 路由使用 `createWebHistory(import.meta.env.BASE_URL)`。部署到站点根目录时可直接使用默认配置。

## 常用脚本

| 命令 | 说明 |
| --- | --- |
| `pnpm dev` | 启动 Vite 开发服务器 |
| `pnpm run type-check` | 运行 `vue-tsc --build` |
| `pnpm run build` | 类型检查并生成生产构建 |
| `pnpm run build-only` | 仅运行 Vite 构建 |
| `pnpm run preview` | 本地预览 `dist/` |
| `pnpm format` | 使用 Oxfmt 格式化 `src/` |
| `pnpm lint` | 运行 Oxlint 和 ESLint；脚本带 `--fix`，会自动修改文件 |

只想检查 lint 而不自动修改文件时，使用 `pnpm exec oxlint .` 和 `pnpm exec eslint .`。

## 部署说明

运行 `pnpm run build` 后，将 `dist/` 发布到静态 Web 服务器。由于使用 HTML5 History 路由，服务器需要将前端路由请求回退到 `index.html`。部署在子路径时，应在 `vite.config.ts` 中配置 Vite 的 `base`，并确保服务器路由回退和资源路径使用相同前缀。

在 IDE 中使用项目工作区 TypeScript 版本：运行 **TypeScript: Select TypeScript Version**，选择 **Use Workspace Version**。
