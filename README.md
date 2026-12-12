# SmartPulse-Server

SmartPulse 工业驾驶舱配套后端服务（NestJS 11 + TypeScript），62 个接口与前端零改动对接。数据已接入 **Prisma + SQLite 持久化**，菜单/工单/计划/任务/设备/维保/质检/参数/字典/通知/角色/用户的增删改会真正落库，重启服务不丢失。

## 一、启动后端

环境要求：Node.js 18+（推荐 22）。

```bash
cd E:/project/SmartPulse-Server
npm install                 # 首次，或依赖有变动时
cp .env.example .env        # 首次：生成配置（含 DATABASE_URL）
npm run prisma:migrate      # 首次：建表（已有库可跳过）
npm run prisma:seed         # 首次：灌入默认数据（可重复执行，幂等）
npm run start:dev           # 开发模式，端口 3000，改代码自动重启
```

其他命令：

```bash
npm run build               # 编译，产物在 dist/
npm run start:prod          # 生产运行（需先 build）
npm run prisma:generate     # 改了 schema.prisma 后重新生成客户端
npm run db:reset            # 清空数据库并重新迁移+seed（危险：会丢用户数据）
```

启动成功的标志：终端出现 `Nest application successfully started`，监听 `http://localhost:3000`。

配置见 `.env.example`：

- `PORT`：端口，默认 `3000`
- `CORS_ORIGIN`：说明用；**实际 CORS 代码按正则放行 localhost/127.0.0.1 任意端口**，覆盖前端 dev 的 5177，无需额外配置

后端**没有设置全局路由前缀**，接口路径就是 `/dashboard`、`/workorders` 这样直接挂载。

## 二、前端对接（关键）

前端仓库 `E:/project/SmartPulse.git` 当前若停在 `main` 分支，那是早期 init 版本（无 API 层、数据由 `useDashboardData.ts` 里 `Math.random()` 自造），**无法对接后端**。必须切到含 API 层的分支——用户当前联调用的是 **`dev1211`**（`dev` 分支也含同样接口）：

```bash
cd E:/project/SmartPulse.git
git checkout dev1211
npm install
```

`dev1211` 分支包含 `src/api/`、`src/api/mock/` 与 `.env.development`，即那套 28 个接口（含计划看板与任务派发）。详细联调步骤见前端仓库根目录的 `联调启动说明.md`。

然后编辑前端 `E:/project/SmartPulse.git/.env.development`：

```diff
- VITE_USE_MOCK=true
- VITE_API_BASE_URL=/api
+ VITE_USE_MOCK=false
+ VITE_API_BASE_URL=http://localhost:3000
```

说明：

- `VITE_USE_MOCK=false` 才会走真实后端（`request.ts` 里判断 `!== 'false'` 才用 mock）
- `VITE_API_BASE_URL` 填后端根地址 `http://localhost:3000`，**不要带 `/api`**（后端无此前缀）
- 改完 `.env` 需重启前端 dev server 才生效

启动前端：

```bash
npm run dev                 # Vite，默认 5177
```

浏览器打开前端地址，登录后即可看到后端返回的数据。登录密码 `123456`（用户名任意非空）。

## 三、验证是否接通

不启动前端也能快速验证后端：

```bash
curl http://localhost:3000/dashboard
```

返回 `{"code":0,"message":"ok","data":{...}}` 即正常。数据类接口每次请求数值会递增波动，连续请求两次应不同。

前端侧判断：打开浏览器开发者工具 Network，看接口请求是否打到 `localhost:3000` 且响应 `code:0`；若仍在本地 mock，说明 `VITE_USE_MOCK` 没生效或 dev server 没重启。

## 四、接口清单（62 个）

- **数据**：GET `/dashboard`、`/home/realtime`、`/production/overview`、`/workorders`
- **计划与任务**：GET `/plan-board`、`/tasks`；POST `/tasks/create`、`/tasks/update`、`/tasks/status`
- **认证**：POST `/auth/login`（密码 `123456`）
- **文件**：GET `/export/workorders`、`/export/production`、`/export/plans`、`/export/tasks`、`/export/devices`、`/export/maintenance`、`/export/energy`、`/export/checks`、`/download/template`；POST `/upload/workorders`（字段名 `file`，真实解析 CSV 并入库）
- **菜单**：GET `/menus`；POST `/menus/create`、`/menus/update`、`/menus/reorder`、`/menus/reset`
- **权限**：GET `/roles`、`/users`、`/user/current`；POST `/roles/menus`、`/users/role`、`/user/switch`、`/access/reset`、`/roles/create`、`/roles/update`、`/roles/delete`
- **设备**：GET `/devices`、`/devices/monitor`；POST `/devices/create`、`/devices/update`、`/devices/status`
- **维保**：GET `/maintenance`；POST `/maintenance/create`、`/maintenance/update`、`/maintenance/status`
- **能耗**：GET `/energy/overview`、`/energy/analysis`
- **质检 / 追溯**：GET `/quality/checks`、`/quality/trace?batch=`；POST `/quality/checks/create`、`/quality/checks/update`、`/quality/checks/result`
- **参数**：GET `/params`；POST `/params/save`、`/params/delete`
- **字典**：GET `/dicts`；POST `/dicts/create`、`/dicts/update`、`/dicts/delete`
- **通知**：GET `/notices`；POST `/notices/create`、`/notices/update`、`/notices/delete`

统一响应 `{ code, message, data }`，`code===0` 成功；业务错误 HTTP 200 + `code≠0`；文件下载带 UTF-8 BOM 与 `filename*` 响应头。

计划和任务的规则与前端 mock 严格对齐：`/plan-board` 的 `taskId` 由未取消任务实时推导；任务状态流转受白名单约束（待接单→执行中→已完成，均可取消，已取消可恢复待接单）；已结束任务不可编辑；同一计划不可重复派发未取消任务。

设备与维保规则与前端对齐：设备状态变更落台账，`/devices/monitor` 每次请求生成负载 / 温度 / 振动快照；维保状态受白名单约束（待处理→处理中→已完成→已关闭，可关闭 / 重开），完成写入实际日期，已结束工单不可编辑。

大屏数据类接口（dashboard/home/production）每次请求仍按内存算法推进（产量、波动值递增），与前端 mock 动态效果一致，无需落库；**菜单/角色/用户/工单/计划/任务/设备/维保/质检/参数/字典/通知的增删改已落库，重启服务后依然保留**。能耗读数是 30 天 × 6 车间 × 4 类型的种子数据，落在 `EnergyReading` 表，总览 / 分析 / 导出都从该表聚合。

质检判定只允许 合格 / 返工 / 报废；不良数不得大于抽检数；质量追溯按批次聚合，工序链从来料到终检推进，任一不良工序之后的节点标记为待处理。角色删除有保护：内置角色不可删，仍有用户引用的角色拒绝删除。参数按 key upsert，数值 / 布尔型会校验值格式；字典按 type + value 唯一。

## 五、目录

```
src/
├── main.ts                     # 入口：CORS、校验管道、响应包装、异常过滤
├── app.module.ts               # 根模块
├── common/                     # 拦截器 / 异常过滤器 / 跳过包装装饰器 / CSV 工具
├── types/                      # ApiResult 与业务类型（对齐前端 types.ts）
├── data/                       # 数据层：dashboard/home/production 内存算法；workorder/plan/task/device/maintenance/energy/system 走 Prisma
├── database/                   # Prisma 单例客户端 + 生命周期服务
├── prisma/                     # schema.prisma / migrations / seed.ts（数据库定义与初始化）
└── modules/
    ├── auth/  dashboard/  home/  production/  workorder/  plan/  task/  device/  maintenance/  energy/  file/
    └── system/{menu,role,user}/
```

数据存放位置：SQLite 单文件 `prisma/dev.db`（由 `.env` 的 `DATABASE_URL` 指定，已 gitignore）。表结构见 `prisma/schema.prisma`：`Menu` / `Role` / `User` / `WorkOrder` / `ProductionPlan` / `DispatchTask` / `Device` / `MaintenanceOrder` / `EnergyReading` / `QualityCheck` / `SysParam` / `DictItem` / `NoticeSetting` / `AppState`。上线时把 datasource 从 `sqlite` 改成 `postgresql`、换连接串即可，接口契约不变。

## 六、代码规范

后续新增或修改代码统一遵循：逻辑简洁、职责清晰；只处理已知数据形态，不对 DTO 已保证的字段层层兜底；注释解释「为什么」而不是重复代码。具体规范见用户级 Skill `smartpulse-dev-guide`。

## 七、下一阶段（P1/P2）

已完成：Prisma + SQLite 持久化（P1 的一部分）。
未引入：JWT 鉴权、Redis 缓存、WebSocket 推送、Swagger 文档、生产环境 PostgreSQL（可平滑切换）。
