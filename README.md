# Vue Admin 管理模板

基于 Vue 3、TypeScript、Vite 和 Element Plus 的管理后台模板，包含登录鉴权、权限控制、主题与布局设置、Mock 接口、通用业务组件和 Markdown 文档菜单。

## 快速开始

环境要求：Node.js `^22.18.0` 或 `>=24.12.0`，并使用 pnpm。

```sh
pnpm install
pnpm dev
```

开发环境默认启用 Mock。演示登录账号：`admin`，密码：`123456`。

```sh
pnpm run build       # 类型检查并构建生产文件
pnpm run type-check  # 仅运行类型检查
pnpm run preview     # 本地预览 dist/
```

## 项目文档

- [项目配置指南](./docs/project-config.md)：环境变量、Mock、接口地址、构建与部署
- [项目使用指南](./docs/usage.md)：登录、页面开发、路由权限和接口接入
- [组件使用文档](./docs/components.md)：通用组件、表单、表格、上传等组件
- [接口契约](./docs/api-contract.md)：Mock 接口、数据结构与响应格式

项目会自动扫描 `docs/**/*.md`，以 Markdown 一级标题生成「文档中心」子菜单。

## 开发检查

`pnpm lint` 会运行带自动修复参数的 Oxlint 和 ESLint。仅检查、不修改文件时可运行：

```sh
pnpm exec oxlint .
pnpm exec eslint .
```

TypeScript 使用 `typescript-native-bridge`。在 VS Code 中如需切换工作区 TypeScript 版本，请运行 **TypeScript: Select TypeScript Version**，选择 **Use Workspace Version**。
