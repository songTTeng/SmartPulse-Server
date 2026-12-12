# SmartPulse-Server

SmartPulse 工业驾驶舱配套后端服务（NestJS 11 + TypeScript），首期用内存 seed 数据跑通全部 21 个接口，与前端零改动对接。

## 启动

```bash
npm install
npm run start:dev        # 开发，端口 3000
npm run build            # 编译，产物在 dist/
npm run start:prod       # 生产运行
```

配置见 `.env.example`：`PORT`（默认 3000）、`CORS_ORIGIN`（允许的前端源）。当前 CORS 允许 `localhost/127.0.0.1` 任意端口，覆盖前端 dev 的 5177。

## 前端切换

修改前端 `E:/project/SmartPulse.git/.env`：

```
VITE_USE_MOCK=false
VITE_API_BASE_URL=http://localhost:3000
```

接口路径、响应体 `{ code, message, data }`（`code===0` 成功）、文件下载的 `Content-Disposition`、上传字段名 `file` 均与前端 mock 一致，无需改前端代码。

## 目录

```
src/
├── main.ts                     # 入口：CORS、校验管道、响应包装、异常过滤
├── app.module.ts               # 根模块
├── common/                     # 拦截器 / 异常过滤器 / 跳过包装装饰器 / CSV 工具
├── config/configuration.ts     # 环境配置
├── types/                      # ApiResult 与业务类型（对齐前端 types.ts）
├── data/                       # 内存 seed 与有状态数据（dashboard/home/production/workorder/system）
└── modules/
    ├── auth/  dashboard/  home/  production/  workorder/  file/
    └── system/{menu,role,user}/
```

## 接口（21 个）

- 数据：GET `/dashboard`、`/home/realtime`、`/production/overview`、`/workorders`
- 认证：POST `/auth/login`（密码 `123456`）
- 文件：GET `/export/workorders`、`/export/production`、`/download/template`；POST `/upload/workorders`
- 菜单：GET `/menus`；POST `/menus/create`、`/menus/update`、`/menus/reorder`、`/menus/reset`
- 权限：GET `/roles`、`/users`、`/user/current`；POST `/roles/menus`、`/users/role`、`/user/switch`、`/access/reset`

数据类接口每次请求会推进内部状态（产量、波动值递增），与前端 mock 的动态效果一致；菜单/角色/用户操作在内存态生效，重启服务后恢复默认。

## 下一阶段（P1/P2）

首期未引入：Prisma 持久化、JWT 鉴权、Redis 缓存、WebSocket 推送、Swagger 文档。数据结构与 controller/service 边界已按模块拆分，可在不改变接口契约的前提下增量接入。
