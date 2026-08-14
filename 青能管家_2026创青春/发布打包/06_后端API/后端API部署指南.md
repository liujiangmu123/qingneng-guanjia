# 青能管家 后端 API 部署指南

> 项目：青能管家——基于校园用能数据的高校宿舍低碳生活服务平台
> 赛事：2026 年"创青春"甘肃省青年创新创业大赛
> 技术栈：Fastify 5 + TypeScript（ESM）+ Swagger（OpenAPI 3.1）+ Vitest
> **全部业务数据均为确定性原型仿真数据**，未接入任何学校真实能源管理系统。

---

## 一、重要定位说明（先读这一段）

**三端演示（网页端 / 安卓 App / 微信小程序）全部内置本地仿真数据，不依赖此后端。** 就算这个 API 完全不部署、不启动，三端的演示照常进行，互不影响。

那这个后端是干什么的？它是**完整后端能力的技术演示**，用于答辩时展示项目的技术深度：

- **可解释规则引擎**：3 条确定性阈值规则（晚间持续高负荷 / 深夜持续负荷 / 节能改善），每次命中都给出基线值、当前值、持续分钟数和中文解释；
- **演示鉴权与角色边界**：学生端只能看本人与本楼数据，管理端止步于楼栋级聚合；无凭证访问受保护接口返回 401；
- **Swagger 交互式文档**：`/docs` 页面可在线试调所有接口；
- **事件复核工作流 + 审计日志**：异常提醒只作为"需人工复核的线索"，管理角色按状态机复核并留痕。

答辩时的推荐用法：本机启动后打开 `http://localhost:3000/docs`，现场演示接口调用与规则解释。

**能力边界声明**：本服务的异常提醒仅提供"需人工复核的线索"，不替代任何电气安全装置与学校既有安全管理制度，不对任何安全后果作出承诺；不从用电曲线推断人员是否在寝或其他敏感行为。全部业务数值为原型仿真数据。

---

## 二、部署包内容

`青能管家_后端API_部署包.zip`（共 60 个文件，zip 内部路径统一使用正斜杠，Windows / macOS / Linux 均可正常解压）：

| 内容 | 说明 |
| --- | --- |
| `dist/`（36 个文件） | TypeScript 编译产物，`node dist/server.js` 直接可跑 |
| `src/`（12 个文件） | TypeScript 源码 |
| `test/`（7 个文件） | Vitest 测试（65 个用例） |
| `package.json` / `package-lock.json` | 依赖清单与锁定版本 |
| `tsconfig.json` | TypeScript 编译配置 |
| `README.md` | 完整接口文档与设计说明 |
| `.env.example` | 环境变量模板 |

**不包含**：`node_modules/`（由 npm 在目标机还原）、`.git/`、任何运行时状态文件。打包前已检查源码目录：不存在 `data/runtime-state.json`、`.env`、`*.db` 等运行时残留，zip 内亦经校验确认不含此类文件。

注意：服务启动后会在**工作目录**自动生成 `data/runtime-state.json`（保存复核状态、任务完成、审计日志等运行时变更）。删除该文件即可恢复确定性初始状态；它不属于部署包内容。

---

## 三、本地运行（答辩演示推荐方式）

前置条件：安装 **Node.js 20 或以上**（推荐 22 LTS，官网 <https://nodejs.org> 下载安装包，一路下一步即可）。安装后在终端确认：

```powershell
node -v    # 应显示 v20.x 及以上
npm -v
```

### 1. 解压并安装生产依赖

```powershell
# 解压 zip 到任意目录（右键"全部解压"也行），然后在该目录打开终端
cd 解压后的目录

# 只装运行所需依赖（约 80 个包，几十秒）
npm install --omit=dev
```

已附带 `package-lock.json`，追求完全一致的版本可用 `npm ci --omit=dev` 代替。

### 2. 启动服务

```powershell
node dist/server.js
```

看到日志显示监听 3000 端口即成功。浏览器打开：

- **Swagger 交互式文档**：<http://localhost:3000/docs>
- 健康检查：<http://localhost:3000/api/v1/health>
- 数据性质声明：<http://localhost:3000/api/v1/data-nature>

停止服务：在终端按 `Ctrl + C`。

### 3. 开发模式与测试（可选，需完整依赖）

```powershell
npm install        # 安装全部依赖（含开发依赖）
npm run dev        # 开发模式，改代码自动重启
npm test           # 运行全部测试（7 个文件 65 个用例）
npm run build      # 重新编译 TypeScript 到 dist/
```

### 4. 端口被占用怎么办

若 3000 端口被占用，用环境变量换端口（变量名见下节）：

```powershell
# PowerShell
$env:PORT = "3100"; node dist/server.js
```

```bash
# macOS / Linux
PORT=3100 node dist/server.js
```

---

## 四、环境变量说明

所有变量**都有可用默认值，不配置任何东西也能直接跑**。如需自定义，把 `.env.example` 复制为 `.env` 再修改（服务启动时自动读取）。

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `HOST` | `0.0.0.0` | 监听地址。`0.0.0.0` 表示本机所有网卡都可访问；只想本机访问可改 `127.0.0.1` |
| `PORT` | `3000` | 监听端口，1—65535 的整数 |
| `CORS_ORIGINS` | `http://localhost:5173,http://localhost:8081` | 允许跨域的来源，逗号分隔。本地演示可设为 `*`（仅限演示） |
| `API_PUBLIC_URL` | `http://localhost:3000` | 显示在 OpenAPI 文档里的服务地址，部署到云端后改成公网地址 |
| `DEMO_TOKEN_SECRET` | 空（用内置公开演示常量） | 演示令牌的 HMAC-SHA256 签名密钥。留空即可；它只是演示鉴权，不是生产安全控制 |
| `RUNTIME_STATE_FILE` | `data/runtime-state.json` | 运行时状态（复核记录、任务完成、审计日志）落盘位置。设为空或 `off` 则纯内存运行，重启即还原初始状态 |

---

## 五、云端部署（可选）

答辩演示不要求云端部署，本地跑就够。以下方案供评委远程体验或加分展示时选用。

### 方案 A：Render 免费实例（无需自己的服务器）

1. 注册 <https://render.com>（可用 GitHub 账号登录）；把解压后的目录推送到一个 GitHub 仓库；
2. 控制台点 **New → Web Service**，连接该仓库；
3. 关键配置：
   - **Runtime**：Node
   - **Build Command**：`npm install && npm run build`
   - **Start Command**：`node dist/server.js`
   - **Instance Type**：Free（免费档）
4. 环境变量（Environment 页签）建议设置：
   - `RUNTIME_STATE_FILE` = `off`（免费实例磁盘不持久，重启会丢文件，纯内存演示更干净）
   - `API_PUBLIC_URL` = Render 分配的地址（形如 `https://xxx.onrender.com`）
   - `CORS_ORIGINS` = 需要跨域调用的前端地址（仅演示可填 `*`）
   - `PORT` 不用设置：Render 自动注入 `PORT`，服务会直接读取；
5. 点 Create，等构建部署完成后访问 `https://xxx.onrender.com/docs` 验证。

**免费实例休眠提醒**：约 15 分钟无请求后实例会自动休眠，下一次访问需要几十秒冷启动。**答辩前几分钟先访问一次健康检查接口把它"唤醒"**，现场演示才不会卡住。

### 方案 B：自有 Linux 服务器 + pm2（Ubuntu / Debian 为例）

```bash
# 1. 安装 Node.js 22（含 npm）
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
node -v

# 2. 上传部署包到服务器并解压
sudo apt-get install -y unzip
mkdir -p ~/qingneng-api
unzip 青能管家_后端API_部署包.zip -d ~/qingneng-api
cd ~/qingneng-api

# 3. 安装生产依赖
npm ci --omit=dev

# 4. 用 pm2 常驻运行
sudo npm install -g pm2
pm2 start dist/server.js --name qingneng-api
pm2 save                # 保存进程列表
pm2 startup             # 按输出提示执行一条命令，实现开机自启

# 常用运维命令
pm2 status              # 查看状态
pm2 logs qingneng-api   # 看日志
pm2 restart qingneng-api
```

放开防火墙 3000 端口（或用 Nginx 反向代理）后，访问 `http://服务器IP:3000/docs` 验证。

---

## 六、验收清单（可复制的完整调用示例)

以下命令 Windows 用 PowerShell 版本，macOS / Linux 用 curl 版本。全部通过即验收合格。

### 1. 健康检查返回 200

```powershell
Invoke-WebRequest -Uri "http://localhost:3000/api/v1/health" | Select-Object StatusCode, Content
```

```bash
curl -i http://localhost:3000/api/v1/health
```

预期：状态码 `200`，返回 `"status":"ok"`，且响应带 `"simulation":true`。

### 2. Swagger 文档可打开

浏览器访问 <http://localhost:3000/docs>，能看到全部接口分组并可在线试调。

### 3. 5 个演示场景接口

```powershell
(Invoke-RestMethod -Uri "http://localhost:3000/api/v1/scenarios").data
```

```bash
curl http://localhost:3000/api/v1/scenarios
```

预期：`data.count` 为 `5`，`data.items` 包含 `normal`、`evening-high`、`late-night`、`improving`、`challenge`。单场景详情（含命中规则与解释）：

```bash
curl http://localhost:3000/api/v1/scenarios/late-night
```

### 4. 完整链路：演示登录 → 学生首页 → 管理端"需人工复核的线索"

PowerShell 版（整段可直接粘贴执行）：

```powershell
# ① 学生演示登录，拿演示令牌（无真实密码，仅角色边界演示）
$student = Invoke-RestMethod -Method Post -Uri "http://localhost:3000/api/v1/auth/demo-login" `
  -ContentType "application/json" -Body '{"role":"student"}'
$studentToken = $student.data.token

# ② 学生用能首页（节能改善场景）
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/student/dashboard?scenario=improving" `
  -Headers @{ Authorization = "Bearer $studentToken" }

# ③ 管理角色演示登录
$manager = Invoke-RestMethod -Method Post -Uri "http://localhost:3000/api/v1/auth/demo-login" `
  -ContentType "application/json" -Body '{"role":"manager"}'
$managerToken = $manager.data.token

# ④ 管理端异常提醒——返回"需人工复核的线索"（深夜场景 1 条）
Invoke-RestMethod -Uri "http://localhost:3000/api/v1/admin/anomalies?scenario=late-night" `
  -Headers @{ Authorization = "Bearer $managerToken" } | ConvertTo-Json -Depth 6
```

curl 版：

```bash
# ① 学生演示登录（从返回 JSON 的 data.token 复制令牌）
curl -X POST http://localhost:3000/api/v1/auth/demo-login \
  -H "content-type: application/json" -d '{"role":"student"}'

# ② 学生用能首页
curl -H "Authorization: Bearer <学生演示令牌>" \
  "http://localhost:3000/api/v1/student/dashboard?scenario=improving"

# ③ 管理角色演示登录
curl -X POST http://localhost:3000/api/v1/auth/demo-login \
  -H "content-type: application/json" -d '{"role":"manager"}'

# ④ 管理端"需人工复核的线索"
curl -H "Authorization: Bearer <管理演示令牌>" \
  "http://localhost:3000/api/v1/admin/anomalies?scenario=late-night"
```

预期：④ 返回 `data.count` 为 `1`，线索含基线值、当前值、持续分钟数与中文解释，并明确标注"仅作为人工复核线索"。

### 5. 权限边界：无凭证访问返回 401

```powershell
Invoke-WebRequest -Uri "http://localhost:3000/api/v1/student/dashboard" -SkipHttpErrorCheck | Select-Object StatusCode
# Windows PowerShell 5.1 无 -SkipHttpErrorCheck 参数，看到红色 401 报错即为预期
```

```bash
curl -i http://localhost:3000/api/v1/student/dashboard
```

预期：状态码 `401`。

---

## 七、为什么不用 Python 打包运行环境

Node 服务的"打包"就是源码 + 构建产物（dist）+ `package.json` / `package-lock.json` 的压缩包，运行时依赖 `node_modules` 由 npm 在目标机按锁定版本还原，Python 无法替代 npm 的依赖解析——本包已按此标准制作（打包工具本身用了 python zipfile，只为保证 zip 内部路径为正斜杠，与运行环境无关）。

---

## 八、打包与"从 zip 还原即可运行"验证记录

验证时间：2026-08-14；验证环境：Windows（PowerShell）+ Node v22.22.0 + npm 10.x。

| 步骤 | 操作 | 结果 |
| --- | --- | --- |
| 1 | 打包前检查源码目录运行时残留（`data/`、`runtime-state.json`、`.env`、`*.db`） | 无残留，无需额外排除 |
| 2 | python zipfile 打包（dist / src / test + 5 个顶层文件，排除 node_modules、.git） | 60 个条目，zip 内部路径全部为正斜杠，`testzip` 完整性校验通过 |
| 3 | 解压到 %TEMP% 校验结构 | 顶层 8 项与预期完全一致；dist 36 / src 12 / test 7 个文件，数量正确；校验后临时目录已删除 |
| 4 | 重新解压到 %TEMP% 临时目录，执行 `npm ci --omit=dev` | 成功，安装 80 个包（本机有缓存约 4 秒，首次下载会更久） |
| 5 | `node dist/server.js` 启动（3000 端口空闲，未换端口） | 启动成功 |
| 6 | `Invoke-WebRequest http://localhost:3000/api/v1/health` | **200**，`"status":"ok"` |
| 7 | 加测：`/docs` 200；`/api/v1/scenarios` 返回 5 场景；学生演示登录→首页 200；管理登录→深夜场景返回 1 条需人工复核的线索；无凭证访问受保护接口 401 | 全部符合预期 |
| 8 | 停止 node 进程、确认 3000 端口释放、删除临时目录 | 完成，无遗留进程与文件 |

补充观察：运行期间服务在工作目录生成了 `data/runtime-state.json`（预期行为，见第四节 `RUNTIME_STATE_FILE`），随临时目录一并清理。

---

## 九、部署包校验信息

| 项 | 值 |
| --- | --- |
| 文件名 | `青能管家_后端API_部署包.zip` |
| 大小 | 146,803 字节（约 143.4 KB） |
| SHA256 | `DDB5EFC006CE802E1D40F180FAC2480366AC7D2C4B443645447FE0F407E733E0` |

校验方法（PowerShell）：

```powershell
Get-FileHash -LiteralPath ".\青能管家_后端API_部署包.zip" -Algorithm SHA256
```

---

*本文档所涉及的全部业务数据均为确定性原型仿真数据，异常提醒仅为"需人工复核的线索"，服务不替代任何电气安全装置与学校既有安全管理制度。*
