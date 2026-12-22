# 大屏配置与展示接入文档

大屏功能支持两种数据模式，切换后前端代码无需改动：

| 模式 | 环境变量 | 数据来源 | 适用场景 |
| --- | --- | --- | --- |
| 本地 JSON 模式 | `VITE_BIG_SCREEN_MODE=local`（默认） | 前端 `public/screens.json`，开发环境保存时写回该文件 | 开发人员在开发环境配置好，打包后随静态资源直接上线，无需后端 |
| 后端接口模式 | `VITE_BIG_SCREEN_MODE=remote` | 后端接口，配置与发布状态都由后端维护 | 配置存后端、线上按启用版本动态展示 |

```dotenv
# .env.development / .env.production
VITE_BIG_SCREEN_MODE=local   # 或 remote
VITE_API_BASE_URL=/api       # remote 模式下的接口前缀
```

开发环境想联调后端接口时，可设置 `VITE_BIG_SCREEN_MODE=remote` 并保持 `VITE_USE_MOCK=true`，前端会走 `src/mock/big-screen.ts` 提供的 Mock 实现。

## 1. 版本模型

- 一个大屏（`BigScreen`）包含多个版本（`versions: ScreenVersion[]`）。
- 每个版本保存一份完整的布局配置（`config`）以及发布/启用状态。
- `version` 字段标记「当前编辑版本」，前端配置页据此渲染画布。
- 线上展示规则：**只展示同时满足 `published === true` 且 `enabled === true` 的版本**。
- 同一大屏同时只能有一个 `enabled` 版本；发布某个版本时前端会同时启用它，并取消其他版本的启用状态；启用旧版本即可实现线上版本回滚。
- `isMainScreen` 是大屏级属性，用于展示页默认选中主屏，与版本无关。

### 发布 / 启用流程

1. 开发人员在配置页编辑当前版本并保存（`PUT /big-screens/:id`）。
2. 点击「发布」：版本标记 `published = true`、`publishedAt = 当前时间`，并自动改为启用（其他版本 `enabled = false`）。
3. 如需切换线上版本，在「版本管理」中对已发布的旧版本点击「启用」，线上立即展示该版本配置。
4. 未发布的版本不允许启用。

## 2. 数据结构

```ts
type ScreenTemplate = 'two-column' | 'three-column' | 'left-main' | 'dashboard' | 'four-grid'

interface ScreenConfig {
  template: ScreenTemplate
  screenWidth: number   // 设计稿宽，如 1920
  screenHeight: number  // 设计稿高，如 1080
  zones: ScreenZone[]   // 区域及其组件
  headerZone: ScreenHeaderZone
}

interface ScreenVersion {
  version: string        // 版本号，如 v1.0、v1.1，同一大屏内唯一
  config: ScreenConfig
  published: boolean     // 是否已发布
  enabled: boolean       // 是否为线上启用版本
  publishedAt?: string   // ISO 时间字符串
}

interface BigScreen {
  id: string
  name: string
  isMainScreen: boolean
  versions: ScreenVersion[]
  version: string        // 当前编辑版本号，便于配置页回显
}
```

`ScreenZone` / `ScreenHeaderZone` / `ScreenComponent` 的结构与前端 `src/views/big-screen/types.ts` 一致，后端可整体透传存储，无需理解内部字段。

示例：

```json
[
  {
    "id": "screen-operations-demo",
    "name": "运营数据大屏",
    "isMainScreen": true,
    "version": "v1.1",
    "versions": [
      {
        "version": "v1.0",
        "published": true,
        "enabled": false,
        "publishedAt": "2026-12-18T08:57:15.324Z",
        "config": {
          "template": "four-grid",
          "screenWidth": 1920,
          "screenHeight": 1080,
          "zones": [
            {
              "components": [],
              "props": {
                "title": "",
                "background": "#111c30",
                "navigateTo": { "screenId": "", "passClickData": true, "paramsJson": "{}" }
              }
            }
          ],
          "headerZone": {
            "component": null,
            "config": { "noPadding": false, "heightMode": "auto", "height": 120 }
          }
        }
      },
      {
        "version": "v1.1",
        "published": true,
        "enabled": true,
        "publishedAt": "2026-12-20T02:10:00.000Z",
        "config": { "...": "同上结构" }
      }
    ]
  }
]
```

> 兼容说明：旧版扁平结构（配置字段直接放在大屏对象上、无 `versions`）仍可被前端自动识别并包装成单个版本，后端也可以继续返回旧结构，但推荐使用上面的 `versions` 结构。

## 3. 接口约定

| 项 | 约定 |
| --- | --- |
| Base URL | `import.meta.env.VITE_API_BASE_URL`，默认 `/api` |
| 请求头 | `Authorization: Bearer <token>`（登录后自动附加） |
| 数据格式 | JSON |
| 统一响应 | `{ "code": 0, "message": "ok", "data": ... }`，`code` 为 `0` 或 `200` 视为成功 |

以下路径均相对于 Base URL。

### 3.1 获取全部大屏（配置页）

```http
GET /big-screens
```

- `data`: `BigScreen[]`
- 返回全部大屏及全部版本，供配置页编辑。

### 3.2 获取线上展示数据（展示页）

```http
GET /big-screens/display
```

- `data`: `BigScreen[]`
- 只返回存在「已发布且启用版本」的大屏；前端会再次按 `published && enabled` 取版本配置渲染。
- 建议后端直接只下发启用版本的配置（`config` 投影到扁平字段）以减小体积，前端两种形式都能解析。

### 3.3 新增大屏

```http
POST /big-screens
Content-Type: application/json

{ "id": "screen-xxx", "name": "新大屏", "isMainScreen": false, "version": "v1.0", "versions": [ ... ] }
```

- `data`: 创建后的 `BigScreen`。
- `id` 由前端生成（`screen-时间戳-随机串`），后端可直接使用或返回自己的 id。

### 3.4 更新大屏（保存配置）

```http
PUT /big-screens/:id
Content-Type: application/json

{ "id": "screen-xxx", "name": "...", "versions": [ ... ] }
```

- 整体覆盖保存，需同时保存版本列表与发布/启用状态。
- `data`: 更新后的 `BigScreen`。

### 3.5 删除大屏

```http
DELETE /big-screens/:id
```

- `data`: `null`。
- 删除后该大屏不再出现在配置页和展示页。

### 3.6 批量覆盖（导入 JSON）

```http
PUT /big-screens
Content-Type: application/json

[ { "id": "...", "name": "...", "versions": [ ... ] } ]
```

- 用于配置页「导入 JSON」：以请求体整体替换大屏集合。
- `data`: 覆盖后的 `BigScreen[]`。

### 3.7 发布版本

```http
PUT /big-screens/:id/versions/:version/publish
Content-Type: application/json

{ "version": "v1.1" }
```

- 前端调用前会先 `PUT /big-screens/:id` 保存最新配置，因此后端只需处理发布状态：
  - 该版本 `published = true`，`publishedAt = 服务端当前时间`
  - 该版本 `enabled = true`，同大屏其他版本 `enabled = false`
- `data`: 更新后的 `BigScreen`。

### 3.8 启用版本

```http
PUT /big-screens/:id/versions/:version/enable
Content-Type: application/json

{ "version": "v1.0" }
```

- 仅允许启用 `published === true` 的版本；否则返回业务错误（`code = 2002`）。
- 启用后该版本 `enabled = true`，同大屏其他版本 `enabled = false`。
- `data`: 更新后的 `BigScreen`。

### 3.9 业务错误码

| code | 场景 |
| --- | --- |
| 0 / 200 | 成功 |
| 2001 | 大屏或版本不存在、请求数据格式错误 |
| 2002 | 版本未发布，不能启用 |
| 2003 | 版本号已存在（后端做唯一校验时使用） |

非 0 时前端会直接弹出 `message`，无需额外处理。

## 4. 前端使用说明

- 配置页：`/big-screen/config`
  - 「版本」下拉切换当前编辑版本；「版本管理」可新建、编辑、发布、启用、删除版本。
  - 「保存」写配置，「发布并启用」发布当前版本并设为线上版本。
  - 本地模式下保存会写回 `public/screens.json`（开发环境）和浏览器 localStorage，重新打包即可上线。
- 展示页：`/big-screen-display?screenId=<大屏 id>`
  - 不传 `screenId` 时优先展示主屏，否则展示第一块可见大屏。
  - 仅渲染已发布且启用的版本配置。
- 相关实现：
  - 数据模式：`src/views/big-screen/config.ts`
  - 数据仓储：`src/views/big-screen/repository.ts`
  - 版本模型：`src/views/big-screen/model.ts`
  - Mock 实现：`src/mock/big-screen.ts`
