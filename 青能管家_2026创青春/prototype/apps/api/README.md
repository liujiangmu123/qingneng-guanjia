# 青能管家 后端仿真 API（原型）

「青能管家——基于校园用能数据的高校宿舍低碳生活服务平台」的后端演示原型，用于 2026 年“创青春”甘肃省青年创新创业大赛（消费新业态新模式新场景专项赛·创新组）。

## 定位

- 仿真对象为 **5 栋高校宿舍楼**（一号宿舍楼至五号宿舍楼）。本项目只做高校宿舍用能，不含教学楼、图书馆、实验室等公共建筑。
- 技术栈：Fastify 5 + TypeScript（ESM）+ Swagger（OpenAPI 3.1）+ Vitest，零重型新增依赖（演示令牌使用 Node 内置 crypto 的 HMAC-SHA256）。
- **全部业务数值为确定性原型仿真数据**：同一场景在任何机器、任何时间返回完全相同的快照，不使用随机数与系统时钟，未接入任何学校真实能源管理系统。运行时操作留痕（审计日志、复核历史、任务完成流水）使用真实操作时间戳，属于演示操作记录，不属于仿真业务数值。
- 每个业务 JSON 响应均带 `"simulation": true` 与 `"dataNature": "原型仿真数据"`，每个 HTTP 响应均带 `x-simulation: true` 响应头。

宿舍楼功率量级设定：晚间基线约 60—120 kW/栋，配电容量参考约 150—220 kW/栋；深夜时段的历史同时段基线明显低于晚间基线（仿真设定约为晚间的 45%）。

## 5 个标准演示场景

场景 id 与名称和 `project-facts.json` 中 `demoScenarios` 完全一致，通过查询参数 `?scenario=` 切换（默认 `normal`）。

| 场景 id | 名称 | 内容 | 预期触发规则 |
| --- | --- | --- | --- |
| `normal` | 正常宿舍 | 5 栋宿舍楼用能均处于各自历史合理区间 | 无 |
| `evening-high` | 晚间持续高负荷 | 一号宿舍楼晚间（18—24点）持续高于历史同时段基线 | `EVENING_SUSTAINED_HIGH` |
| `late-night` | 深夜异常持续负荷 | 一号宿舍楼深夜（0—6点）明显高于历史同时段基线且持续 | `LATE_NIGHT_PERSISTENT`（仅人工复核线索） |
| `improving` | 节能改善 | 一号宿舍楼本周相对自身合理周基线改善约 13%，授予低碳积分 | `IMPROVEMENT_RECORDED` |
| `challenge` | 低碳挑战周 | 3 栋宿舍楼达成自身改善目标，以匿名代号在同类型宿舍间展示聚合效果 | `IMPROVEMENT_RECORDED`（3 栋） |

## 规则引擎（确定性阈值，可解释）

| 规则码 | 时间窗口 | 触发条件 |
| --- | --- | --- |
| `EVENING_SUSTAINED_HIGH` | 晚间 18:00—24:00 | 当前功率 ≥ 历史同时段基线 × 130%，且持续 ≥ 45 分钟 |
| `LATE_NIGHT_PERSISTENT` | 深夜 00:00—06:00 | 当前功率 ≥ 历史同时段基线 × 150%，且持续 ≥ 60 分钟 |
| `IMPROVEMENT_RECORDED` | 本周（自然周） | 本周累计用电 ≤ 自身合理周基线 × 92%（改善不少于 8%） |

每条规则命中结果均可解释：给出**基线值、当前值、持续分钟数**、偏离百分比与中文说明，并附能力边界声明（见下文）。异常规则输出仅作为人工复核线索；改善规则以宿舍自身历史基线为参照，不与其他宿舍攀比。

## 碳排折算口径

涉及碳排折算处统一使用 **0.4471 kgCO₂/kWh**（甘肃省2023年电力平均排放因子，估算口径，仅用于原型演示换算，非计量认证），响应中的 `carbonBasis` / `carbonFactor` 字段均注明该口径。

## 运行方式

需要 Node.js 20 及以上。

```bash
npm install   # 安装依赖
npm test      # 运行全部测试（65 个用例：场景、规则、鉴权、工作流、台账、周报、持久化）
npm run dev   # 本地开发（默认 http://localhost:3000）
npm run build # TypeScript 编译到 dist/
npm start     # 以编译产物启动
```

- 交互式 OpenAPI 文档：`http://localhost:3000/docs`
- 数据性质声明：`http://localhost:3000/api/v1/data-nature`
- 健康检查：`http://localhost:3000/api/v1/health`

所有配置均有可用默认值；如需自定义可复制 `.env.example` 为 `.env`。

## 演示鉴权（双通道，均非真实登录）

受保护接口支持两种等价的演示鉴权通道，**均仅用于原型演示的角色边界展示，不是真实登录、真实账号或生产鉴权**：

### 通道一：演示登录 + Bearer 演示令牌

`POST /api/v1/auth/demo-login` 按角色签发**演示令牌**（Node 内置 crypto HMAC-SHA256 内存签发，无真实密码，默认密钥为公开演示常量，有效期 12 小时）：

```bash
# 学生登录（userId 可省略，默认 student-demo-001）
curl -X POST http://localhost:3000/api/v1/auth/demo-login \
  -H "content-type: application/json" \
  -d '{"role":"student"}'

# 管理登录（manager 与 admin 等价，为管理角色别名）
curl -X POST http://localhost:3000/api/v1/auth/demo-login \
  -H "content-type: application/json" \
  -d '{"role":"manager","userId":"manager-demo-001"}'

# 使用返回的 data.token 访问受保护接口
curl -H "Authorization: Bearer <演示令牌>" \
  "http://localhost:3000/api/v1/student/dashboard?scenario=improving"
```

### 通道二：演示请求头（原通道，向后兼容）

- `x-demo-role: student`、`x-demo-role: admin` 或 `x-demo-role: manager`（manager 为 admin 别名）
- `x-demo-user-id: student-demo-001`（3—64 位字母、数字、下划线或连字符）

```bash
curl -H "x-demo-role: student" \
  -H "x-demo-user-id: student-demo-001" \
  "http://localhost:3000/api/v1/student/dashboard?scenario=improving"
```

学生端只返回本人所在寝室与本宿舍楼的演示聚合；管理端止步于宿舍楼栋级聚合，不返回学生、寝室门牌或设备身份标识；排行榜默认使用匿名宿舍代号。

## 事件复核工作流（状态机 + 审计）

规则事件由 5 个确定性场景推导为种子事件（共 6 条，初始均为“待复核”），管理角色按状态机复核，体现“可审计”隐私原则：

```text
待复核 pending-review ──→ 已确认可解释 confirmed-explainable ──→ 已关闭 closed（终态）
        │                        ↑
        ├──→ 转现场跟进 field-followup ──→ 已关闭 closed
        └──→ 已关闭 closed
```

- 非法流转返回 `409 EVENT_INVALID_TRANSITION`，并在 `error.details.allowedTargets` 给出允许的下一状态。
- 每次成功流转写入事件复核历史与审计日志（含操作者、前后状态、备注、真实操作时间）。

```bash
# 列出事件（支持 scenario / status / dormId 过滤）
curl -H "x-demo-role: admin" -H "x-demo-user-id: admin-demo-001" \
  "http://localhost:3000/api/v1/events?scenario=evening-high&status=pending-review"

# 复核：待复核 → 已确认可解释
curl -X POST -H "x-demo-role: admin" -H "x-demo-user-id: admin-demo-001" \
  -H "content-type: application/json" \
  -d '{"targetStatus":"confirmed-explainable","note":"确认为晚间集中使用大功率设备，可解释。"}' \
  "http://localhost:3000/api/v1/events/evt-evening-high-dorm-1-evening_sustained_high/review"

# 审计日志（仅管理角色；支持 action / limit 过滤）
curl -H "x-demo-role: admin" -H "x-demo-user-id: admin-demo-001" \
  "http://localhost:3000/api/v1/audit-log?action=EVENT_REVIEWED"
```

## 积分台账与任务完成

台账 = 期初结转 1270 分 + 场景预置流水（确定性仿真）+ 任务完成流水（运行时）。期初与预置流水相加恰好等于各场景积分余额（normal 1320 / improving 1440 / challenge 1400）。分级授权：学生仅可查询本人台账，管理角色不可查看学生个人积分明细。

```bash
# 本人积分台账（逐笔含 balanceAfter）
curl -H "x-demo-role: student" -H "x-demo-user-id: student-demo-001" \
  "http://localhost:3000/api/v1/students/student-demo-001/points-ledger?scenario=improving"

# 完成任务加积分（写台账 + 审计；重复完成返回 409）
curl -X POST -H "x-demo-role: student" -H "x-demo-user-id: student-demo-001" \
  "http://localhost:3000/api/v1/tasks/task-004/complete"
```

任务完成状态按**用户 + 场景**隔离，并联动学生端首页（积分余额、待办数）、任务列表与积分账户。

## 结构化周报

`GET /api/v1/reports/weekly?scenario=&buildingId=`，按角色返回不同粒度（周期为仿真自然周 2026-06-15 至 2026-06-21）：

- **管理角色**：校园汇总（周电量、相对基线变化、碳排估算 0.4471 口径）、5 栋楼栋级明细、异常/改善事件数、复核进度、活动效果；`buildingId` 可聚焦单栋。
- **学生角色**：仅本人宿舍楼明细 + 匿名校园聚合 + 个人积分任务；请求其他楼栋返回 `403 REPORT_SCOPE_FORBIDDEN`。

```bash
curl -H "x-demo-role: admin" -H "x-demo-user-id: admin-demo-001" \
  "http://localhost:3000/api/v1/reports/weekly?scenario=challenge&buildingId=dorm-3"

curl -H "x-demo-role: student" -H "x-demo-user-id: student-demo-001" \
  "http://localhost:3000/api/v1/reports/weekly?scenario=improving"
```

## 运行时状态持久化（可选）

复核状态、任务完成、审计日志以内存为主；`npm start` / `npm run dev` 默认将运行时变更写入 `data/runtime-state.json`（已被 `.gitignore`），启动时读取恢复。设 `RUNTIME_STATE_FILE=`（空）或 `off` 可关闭落盘；删除该文件即恢复确定性初始状态；文件损坏时自动忽略并按初始状态启动。测试与直接调用 `buildApp()` 默认纯内存，保证确定性。

## 接口列表

公开与系统接口：

- `GET /` 服务导航
- `GET /api/v1/health` 健康检查
- `GET /api/v1/version` 版本信息
- `GET /api/v1/data-nature` 数据性质与能力边界声明
- `GET /api/v1/openapi` OpenAPI 文档（JSON）
- `GET /api/v1/scenarios` 场景列表
- `GET /api/v1/scenarios/:scenarioId` 场景详情（读数 + 命中规则）
- `GET /docs` 交互式文档
- `POST /api/v1/auth/demo-login` 演示登录，签发演示令牌（无真实密码）

学生端（student）：

- `GET /api/v1/student/dashboard` 用能首页（含低碳挑战周匿名看板，联动运行时积分/任务）
- `GET /api/v1/student/trend?range=7d|30d` 用能走势
- `GET /api/v1/student/points` 低碳积分账户（含运行时流水）
- `GET /api/v1/student/tasks?status=all|todo|completed` 宿舍节能任务（含运行时完成状态）
- `GET /api/v1/students/:studentId/points-ledger` 低碳积分台账（仅本人，逐笔 balanceAfter）
- `POST /api/v1/tasks/:taskId/complete` 完成任务加积分（写台账 + 审计）

管理端（admin / manager）：

- `GET /api/v1/admin/overview` 宿舍用能总览（含周电量与碳排估算）
- `GET /api/v1/admin/buildings` 宿舍楼栋级用能列表
- `GET /api/v1/admin/anomalies` 异常提醒（人工复核线索）
- `GET /api/v1/admin/events` 规则事件处理视图（含复核状态富化）
- `GET /api/v1/admin/activities` 校园低碳活动聚合
- `GET /api/v1/events?scenario=&status=&dormId=` 事件复核工作台（状态过滤）
- `POST /api/v1/events/:eventId/review` 复核事件（状态机流转）
- `GET /api/v1/audit-log?action=&limit=` 审计日志
- `GET /api/v1/reports/weekly?scenario=&buildingId=` 结构化周报（学生角色亦可访问，粒度不同）

规则引擎（admin / manager）：

- `GET /api/v1/rules` 规则定义列表
- `POST /api/v1/rules/evaluate` 对调用方提供的仿真读数做规则评估（不存储）

业务读取接口均支持可选的 `scenario` 查询参数。

## 校验、CORS 与错误信封

Fastify JSON Schema 校验路径参数、查询参数与请求体，未知字段将被拒绝。允许的跨域来源通过逗号分隔的 `CORS_ORIGINS` 配置（允许头含 `authorization`）。

错误统一信封（业务错误码含 `EVENT_NOT_FOUND`、`EVENT_INVALID_TRANSITION`、`TASK_NOT_FOUND`、`TASK_ALREADY_COMPLETED`、`LEDGER_SCOPE_FORBIDDEN`、`REPORT_SCOPE_FORBIDDEN`、`DEMO_TOKEN_INVALID`、`DEMO_TOKEN_EXPIRED` 等）：

```json
{
  "simulation": true,
  "generatedAt": "2026-06-15T08:00:00.000Z",
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "请求未通过参数校验。"
  },
  "requestId": "req-1"
}
```

## 真实性与能力边界声明

- **仿真数据**：当前原型采用确定性仿真宿舍用能数据完成业务逻辑和产品功能验证，不代表任何真实校园、宿舍楼、学生或真实用电；实际部署阶段将根据学校既有分户计量系统的数据条件进行接口适配。
- **演示鉴权**：演示令牌与演示请求头均无真实账号体系，密钥为公开演示常量，不构成生产安全控制。
- **不替代安全装置与制度**：本服务只提供异常用电辅助识别、风险提示和人工复核线索，**不替代漏电保护器、空气开关或学校既有安全制度**，不承诺防止火灾或杜绝事故。
- **不推断在寝与敏感行为**：不从用电曲线推断人员是否在寝，不推断具体电器、身份、健康或其他敏感行为。
- **默认匿名与可审计**：排行榜与同类型宿舍对比默认使用匿名宿舍代号，以自身改善为主；管理端复核等运行时操作写入审计日志。
- 碳排折算为估算口径（见上文），市场与节能效果均需在真实试点中验证。

## 原型限制

- 业务数值为固定仿真快照；运行时变更（复核、任务完成、审计）默认落盘 `data/runtime-state.json`，删除该文件即恢复初始状态，无数据库与写并发控制。
- 无真实采集、预测、计费、消息通知；事件闭环仅演示复核状态机，不触达真实处置流程。
- 演示令牌与演示请求头均可伪造，不是生产安全控制。
- 固定阈值未经真实校园基线校准。
- 未实现限流、多租户与高可用；审计日志为演示留痕，非等保级审计。
