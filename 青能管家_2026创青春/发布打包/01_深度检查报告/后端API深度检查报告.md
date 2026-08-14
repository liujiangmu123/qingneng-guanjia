# 后端 API 深度检查报告

- 项目：青能管家——基于校园用能数据的高校宿舍低碳生活服务平台（2026 年"创青春"甘肃省青年创新创业大赛参赛原型）
- 检查对象：`prototype/apps/api`（Fastify 5 + TypeScript ESM + Swagger/OpenAPI 3.1 + Vitest）
- 检查时间：2026-08-14
- 检查环境：Windows PowerShell，Node v22.22.0，npm 11.9.0
- 事实基准：`青能管家_2026创青春/project-facts.json`（schemaVersion 1.0.0，lastUpdated 2026-08-13）
- 检查结论：**依赖安装、全部测试、TypeScript 构建、服务启动与接口冒烟验证全部通过；未发现需要修复的问题，未修改任何代码。**

---

## 一、依赖安装

在 `apps/api` 目录执行 `npm install`，结果 `up to date in 745ms`，退出码 0。依赖树完整（Fastify 5.11.3、@fastify/swagger 9.8.1、@fastify/swagger-ui 6.1.1、@fastify/cors 11.3.0、dotenv 17.4.2；开发依赖 vitest 4.1.10、typescript 7.0.2、tsx 4.23.12、oxlint 1.78.0）。

## 二、测试结果：7 个文件 65 个用例全部通过

执行 `npm test`（vitest run），结果：**Test Files 7 passed (7)，Tests 65 passed (65)**，退出码 0，耗时约 1.5s。另以 `--reporter=verbose` 复跑一次确认逐用例通过。各文件用例分布：

| 测试文件 | 用例数 | 覆盖内容 |
| --- | --- | --- |
| `test/api.test.ts` | 15 | 端到端：健康检查、数据性质声明、x-simulation 响应头与 CORS、5 场景列表与详情、角色边界（401/403）、学生首页/走势/积分/任务、管理端异常/事件/活动、参数校验错误信封、规则评估接口、OpenAPI 文档 |
| `test/auth.test.ts` | 10 | 演示登录签发 Bearer 演示令牌、manager 别名规范化为 admin、双通道等价性、伪造签名 401、过期令牌 401、非法请求 400、登录写入审计日志 |
| `test/ledger.test.ts` | 6 | 积分台账期初 1270 与场景余额不变量、仅本人可查（403）、完成任务加积分联动视图、重复完成 409、未知任务 404、按用户+场景隔离 |
| `test/persistence.test.ts` | 3 | 运行时状态落盘与重启恢复、损坏文件忽略保持确定性初始状态、内存模式 |
| `test/reports.test.ts` | 7 | 管理端/学生端周报分级授权、buildingId 过滤、越权 403、运行时积分联动、挑战周匿名代号 |
| `test/rule-engine.test.ts` | 13 | 三条规则阈值边界（130%/45min、150%/60min、92%）、时间窗判断、可解释输出字段、确定性重复评估一致、5 场景预期命中、宿舍功率量级校验 |
| `test/workflow.test.ts` | 11 | 6 条种子事件、状态机合法/非法流转（409）、复核历史与操作者、审计日志过滤、学生越权 403 |

无失败用例，**无需修复**。

## 三、构建结果

执行 `npm run build`（`tsc -p tsconfig.json`），退出码 0，无编译错误。`dist/` 下 36 个产物文件（12 个模块的 .js/.js.map/.d.ts 及 server 等）时间戳全部更新为本次构建时间（2026-08-14 02:17:08），产物与 `src/` 同步。

## 四、接口冒烟验证记录

以编译产物启动服务：`node dist/server.js`（环境变量 `RUNTIME_STATE_FILE=off`，纯内存模式，避免遗留状态文件），监听 0.0.0.0:3000。使用 `Invoke-WebRequest` 验证：

| # | 请求 | 结果 |
| --- | --- | --- |
| 1 | `GET /api/v1/health` | 200，`{"simulation":true,"status":"ok","service":"qingneng-guan-jia-api","storage":"deterministic-memory"}`，响应头 `x-simulation: true` |
| 2 | `GET /` | 200，服务导航 JSON（`dataNature:"原型仿真数据"`，指向 /docs、/api/v1/data-nature、demo-login） |
| 3 | `GET /docs` | 200，`text/html`，Swagger UI 页面正常返回 |
| 4 | `GET /api/v1/scenarios` | 200，`count=5`，ids 依次为 normal、evening-high、late-night、improving、challenge |
| 5 | `POST /api/v1/auth/demo-login`（body `{"role":"student"}`） | 200，签发 `demo1.` 前缀演示令牌（HMAC-SHA256，12 小时有效期） |
| 6 | `GET /api/v1/student/dashboard?scenario=improving`（Authorization: Bearer 演示令牌） | 200，一号宿舍楼 `status=improved`、周改善 13%、碳因子 0.4471 |
| 7 | `GET /api/v1/admin/anomalies?scenario=late-night`（x-demo-role/x-demo-user-id 头通道） | 200，count=1，`LATE_NIGHT_PERSISTENT`，当前 78 kW / 基线 42 kW / 持续 85 分钟，explanation 与 reviewNote 完整 |
| 8 | `GET /api/v1/student/dashboard`（无任何凭证） | 401，`DEMO_AUTH_REQUIRED` 错误信封 |

验证完毕后停止 node 进程，确认 3000 端口释放，且未遗留 `data/runtime-state.json`。

冒烟第 7 项返回的异常提醒原文（验证红线口径）：

> 一号宿舍楼深夜当前功率 78 kW，明显高于历史同时段基线 42 kW（约 85.7%），已持续 85 分钟。本条仅作为人工复核线索，请按学校流程检查是否存在长时间运行设备。
>
> reviewNote：本提示仅为人工复核线索（原型仿真数据）：不推断具体电器，不判断人员是否在寝，不替代漏电保护器、空气开关或学校既有安全制度，不承诺防止火灾或杜绝事故。

## 五、功能核对表

| 核对项 | 结论 | 依据 |
| --- | --- | --- |
| 5 个演示场景齐全且与 project-facts.json 口径一致 | ✅ 通过 | `src/simulation.ts` 中 SCENARIOS 的 id、name、message 与 `project-facts.json` 的 `demoScenarios` **逐字一致**（normal 正常宿舍 / evening-high 晚间持续高负荷 / late-night 深夜异常持续负荷 / improving 节能改善 / challenge 低碳挑战周）；`api.test.ts`、`rule-engine.test.ts` 亦有断言；冒烟第 4 项实测返回一致 |
| 规则引擎可解释 | ✅ 通过 | `src/rule-engine.ts` 三条确定性阈值规则（晚间 ≥130% 且 ≥45min、深夜 ≥150% 且 ≥60min、周改善 ≥8%），每条命中输出基线值、当前值、单位、偏离百分比、持续分钟数、中文 explanation 与能力边界 reviewNote；`GET /api/v1/rules` 公布规则定义，`POST /api/v1/rules/evaluate` 支持对调用方读数评估 |
| 异常提醒表述符合红线 | ✅ 通过 | 异常输出统一定位为"人工复核线索"，reviewNote 明确"不替代漏电保护器、空气开关或学校既有安全制度，不承诺防止火灾或杜绝事故"，与 project-facts.json `truthBoundaries.safety` 一致；测试中有专门断言 |
| 鉴权 / 演示 token 机制可用 | ✅ 通过 | 双通道：① `POST /api/v1/auth/demo-login` 内存签发 HMAC-SHA256 演示令牌（`demo1.` 前缀、12h 有效、timingSafeEqual 验签、过期/伪造分别返回 DEMO_TOKEN_EXPIRED / DEMO_TOKEN_INVALID）；② `x-demo-role` + `x-demo-user-id` 请求头（manager 为 admin 别名）。角色越权 403、缺凭证 401，冒烟实测通过 |
| Swagger 文档路由 | ✅ 通过 | `@fastify/swagger` + `@fastify/swagger-ui` 注册于 `/docs`（冒烟实测 200），另有 `GET /api/v1/openapi` 返回带 `x-simulation` 标记的 OpenAPI 3.1 JSON；文档 info 明确声明仿真性质 |
| 启动端口与 .env.example 一致 | ✅ 通过 | `server.ts` 默认 `PORT=3000`、`HOST=0.0.0.0`、`RUNTIME_STATE_FILE=data/runtime-state.json`（可设 off），与 `.env.example` 的 PORT=3000、HOST=0.0.0.0、API_PUBLIC_URL=http://localhost:3000、CORS_ORIGINS 默认值、RUNTIME_STATE_FILE 说明逐项一致；README 运行说明同口径 |
| 碳排折算口径 | ✅ 通过 | 统一使用 0.4471 kgCO₂/kWh（甘肃省 2023 年电力平均排放因子，估算口径），与 project-facts.json `carbonEmissionFactor` 一致，响应中 carbonBasis 字段注明口径 |
| 数据性质声明 | ✅ 通过 | 所有业务响应带 `simulation:true` 与 `dataNature:"原型仿真数据"`，HTTP 层带 `x-simulation:true` 响应头；`GET /api/v1/data-nature` 提供完整能力边界声明（无真实电表、无个人数据、不用于运行决策） |
| 确定性 | ✅ 通过 | 业务数值不使用随机数与系统时钟（固定快照 2026-06-15），`rule-engine.test.ts` 断言重复评估结果完全一致；运行时留痕（审计/复核/任务完成）使用真实时间戳并在文档中区分说明 |

## 六、修复项

本次检查**未发现失败测试、构建错误或接口异常，未修改任何源代码、测试或配置**。npm install 亦无新增/变更依赖。

## 七、遗留风险（均为原型定位内的已知边界，README"原型限制"已如实声明）

1. **演示鉴权非生产安全**：演示令牌默认密钥为公开常量、请求头通道可任意伪造，仅用于角色边界演示；正式产品需替换为真实账号体系。
2. **固定阈值未经真实校园基线校准**：130%/45min、150%/60min、92% 等阈值为演示设定，试点阶段需按学校真实数据调参。
3. **无数据库与并发控制**：运行时状态默认落盘单个 JSON 文件（`data/runtime-state.json`，gitignored），无写并发控制；演示后删除该文件即可恢复确定性初始状态。本次冒烟以 `RUNTIME_STATE_FILE=off` 运行，未产生该文件。
4. **未实现限流、多租户与高可用**；审计日志为演示留痕，非等保级审计。
5. **Windows 控制台编码提示**：响应体本身为正确的 UTF-8（浏览器与 Swagger UI 显示正常）；在 Windows PowerShell 中用命令行调试时需先执行 `[Console]::OutputEncoding = [System.Text.Encoding]::UTF8`，否则中文仅在控制台显示为乱码（非服务端问题）。
6. **dist 产物随仓库保存**：后续改动 `src/` 后需重新执行 `npm run build` 保持产物同步（本次已同步）。

---

报告由后端 API 深度检查代理生成；检查过程未改动"申报材料"目录与项目根目录的 00~07 系列文档。
