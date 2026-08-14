# 安卓 App 深度检查报告（青能管家 · Expo/React Native）

- 检查对象：`prototype/apps/mobile`（Expo SDK 57.0.12 + React Native 0.86.2 + TypeScript 6.0，npm 管理）
- 事实基准：`青能管家_2026创青春/project-facts.json`（schemaVersion 1.0.0，lastUpdated 2026-08-13）
- 检查日期：2026-08-14
- 检查环境：Windows（Node v22.22.0 / npm 11.9.0），本机无 Java、无 Android SDK

---

## 一、依赖安装与类型检查结果

| 检查项 | 命令 | 结果 |
| --- | --- | --- |
| 依赖安装 | `npm install` | 通过（up to date，退出码 0） |
| 类型检查（修改前） | `npx tsc --noEmit` | 通过，0 错误（退出码 0） |
| 类型检查（app.json 修改后重跑） | `npx tsc --noEmit` | 通过，0 错误（退出码 0） |
| 配置解析验证 | `npx expo config --type public` | 通过，配置正常解析，sdkVersion 57.0.0（退出码 0） |
| 健康检查 | `npx expo-doctor` | 通过，20/20 checks passed，无问题（退出码 0） |

TypeScript 采用 `strict: true`（继承 `expo/tsconfig.base`），全程零类型错误，无需代码修复。

## 二、功能完整性核对表

逐一阅读了 `App.tsx`、`src/AppRoot.tsx`、`src/AppShell.tsx`、全部 7 个屏幕文件、`src/data/*`、`src/storage/index.ts` 及核心组件（AppHeader、BottomNav、PrototypeBanner、ScenarioModal 等）。

### 2.1 学生端功能

| 功能 | 状态 | 实现位置与说明 |
| --- | --- | --- |
| 今日用电 | ✅ 完整 | 首页 hero 卡展示 `scenario.today`（kWh，动画数字），标注"截至 22:00 · 个人宿舍模拟口径"，并与个人基线对比显示 ±% |
| 本周趋势 | ✅ 完整 | 洞察页 `weekTrend`（周一~周日 7 点）+ `monthTrend`（近四周），SegmentedControl 切换；首页另有今日 8 段分时柱状图，柱形可点选 |
| 异常提醒（可解释原因） | ✅ 完整 | 提醒页每条提醒可展开"为什么收到这条提醒"（依据 `scenario.reason`）；深夜场景表述为"需人工复核""只提供人工复核线索"，符合红线口径 |
| 节能建议 | ✅ 完整 | 洞察页"行动建议"卡（`scenario.suggestion`），弹层说明推荐逻辑与估算边界；关闭"个性化节能建议"后自动降级为通用提示 |
| 低碳积分 | ✅ 完整 | 场景基础分 + 3 项任务分（12/20/15）+ 打卡分（8），首页与低碳页同步显示；明示"原型积分不可兑换，不对应真实权益" |
| 宿舍低碳等级 | ✅ 完整 | `scenario.grade`（A+/A/B/C）+ 等级说明（`gradeCaption`），首页等级环与 mini 卡展示 |
| 低碳任务 | ✅ 完整 | 3 项内置任务（照明/空调/待机）可勾选与取消，另有"今日打卡 +8"；任务状态持久化 |
| 低碳成长记录 | ✅ 完整 | 低碳页"积分记录"视图：动态合并当日打卡与已完成任务 + 3 条预置历史记录，均标注"原型积分记录，不对应真实账户" |
| 场景切换（5 场景） | ✅ 完整 | `normal`、`evening-high`、`late-night`、`improving`、`challenge` 全部就位；入口有 3 处（页头场景芯片、"我的"页菜单、底部弹层单选），切换即时生效并有 Toast 反馈 |

### 2.2 免责声明与能力边界

| 检查项 | 状态 | 说明 |
| --- | --- | --- |
| 原型仿真数据免责声明 | ✅ 存在 | `PrototypeBanner` 常驻页眉（"原型｜仿真数据 · 未连接真实宿舍电表"），所有主界面可见；引导页底部、"我的"页脚、下拉刷新 Toast（"仿真数据已刷新 · 未连接真实电表"）多处强化 |
| 能力边界说明（AboutModal） | ✅ 存在 | "关于青能管家"弹层含 4 条能力边界（未接入真实系统 / 无计费·控制·安全告警·推送能力 / 异常提示不替代漏电保护器与空气开关 / 不声称真实试点与节能率）+ 隐私六原则 + 数据与估算口径 |
| 红线扫描 | ✅ 通过 | 全源码无"防止火灾 / 杜绝事故"类声称；"替代漏电保护器"仅出现在否定句中；提醒页另有"这不是安全告警系统"警示卡，提示真实异味/火花应联系宿管；无电器级识别声称（明示"不识别具体电器或人员状态""系统不推断具体电器"）；不推断人员在寝（隐私原则"目的限制"明示）；排行匿名（"默认匿名"原则 + 挑战场景"不使用个人排名"） |

### 2.3 AsyncStorage 持久化

✅ 正常。`src/storage/index.ts` 使用 `@react-native-async-storage/async-storage` 2.2.0（SDK 57 官配版本）：

- 两个带版本号的 key：`qingneng.appState.v1`（场景、任务、打卡、提醒与隐私开关）与 `qingneng.onboardingSeen.v1`（首次引导标记）；
- 读取时做宽松校验（`sanitizeAppState`），字段缺失或类型不符自动回退默认值，损坏数据不会导致崩溃；
- `AppShell` 启动时水合（未完成前显示 LaunchScreen），任一持久化字段变化后自动写回；读写异常均静默降级为内存态；
- "重置演示数据"通过恢复默认状态并触发保存实现覆写，效果正确（`clearAppState()` 是未被调用的备用函数，不影响功能）。

### 2.4 与 project-facts.json 口径核对

| 口径项 | facts 基准 | App 实现 | 一致性 |
| --- | --- | --- | --- |
| demoScenarios 5 个 id | normal / evening-high / late-night / improving / challenge | `SCENARIOS` 的 5 个 key 完全相同 | ✅ |
| 场景中文名 | 正常宿舍 / 晚间持续高负荷 / 深夜异常持续负荷 / 节能改善 / 低碳挑战周 | 完全相同 | ✅ |
| 场景 message 语义 | 如 late-night"高于历史同时段基线，请检查长时间运行设备" | 场景 tagline/reason/suggestion 语义一致（基线比较 + 建议检查长时间运行设备，不指认电器） | ✅ |
| 碳排折算系数 | 0.4471 kgCO₂/kWh（甘肃省 2023 年电力平均 CO₂ 排放因子，仅教育性估算） | `CARBON_FACTOR_KG_PER_KWH = 0.4471`，AboutModal 与首页均标注口径 | ✅ |
| 各场景 carbon 数值 | —（由 today × 0.4471 推导） | 3.6→1.61、6.8→3.04、5.1→2.28、2.7→1.21、3.0→1.34，与 today×0.4471 四舍五入完全吻合 | ✅ |
| truthBoundaries（safety 等） | 不替代漏电保护器/空气开关，不承诺防火 | `CAPABILITY_BOUNDARIES` 逐条对齐 | ✅ |
| privacyPrinciples 六原则 | 最小必要/分级授权/目的限制/默认匿名/可审计/有期限 | AboutModal"隐私六原则摘要"逐条对齐 | ✅ |

## 三、app.json 安卓打包就绪度检查

### 3.1 检查发现（修改前）

- ✅ `android.package` 已有：`cn.qingneng.guardian.prototype`；`ios.bundleIdentifier` 同值；
- ❌ 缺少顶层 `icon`；
- ❌ 缺少 `android.adaptiveIcon`（assets 中 4 张安卓图标素材未被引用）；
- ❌ 缺少 splash 声明（依官方 v57 文档，SDK 57 原生启动屏不再使用顶层 `splash` 字段，须经 `expo-splash-screen` 配置插件声明；文档中仅存 `web.splash` 用于 PWA）；
- ❌ 缺少 `web.favicon`。

### 3.2 已完成的修复

1. 安装 `expo-splash-screen@~57.0.6`（`npx expo install` 自动匹配 SDK 57 兼容版本，写入 package.json 与 package-lock.json）；
2. 按 Expo SDK 57 规范补全 `app.json`：
   - `icon: "./assets/icon.png"`（1024×1024，符合官方推荐）；
   - `android.adaptiveIcon`：`foregroundImage`（512×512）+ `backgroundImage`（512×512，与前景同尺寸，满足官方"必须同尺寸"约束）+ `monochromeImage`（432×432，Android 13+ 主题图标标准尺寸）+ `backgroundColor #F3F6F2`；
   - `plugins`：`["expo-splash-screen", { image: "./assets/splash-icon.png", imageWidth: 200, resizeMode: "contain", backgroundColor: "#F3F6F2" }]`；
   - `web.favicon: "./assets/favicon.png"`（48×48）。
3. 修改后验证：`npx tsc --noEmit` 通过；`npx expo config --type public` 解析成功，icon / adaptiveIcon / splash 插件 / favicon 全部出现在解析结果中；`npx expo-doctor` 20/20 通过。

### 3.3 就绪度结论

app.json 层面的安卓打包配置已就绪：包名、版本（0.2.0）、竖屏、图标、自适应图标（含 monochrome）、启动屏插件、状态栏与背景色均已声明且可解析，无需 prebuild 即可交由 EAS Build 或带 Android SDK 的环境出包。

## 四、发现并修复的问题汇总

| # | 问题 | 处理 |
| --- | --- | --- |
| 1 | app.json 未声明 icon / android.adaptiveIcon / splash / web.favicon，assets 下 6 张素材处于"有素材无声明"状态，直接打包将使用默认图标与白屏启动页 | 已按 SDK 57 规范全部补全（见 3.2），并通过 expo config / expo-doctor / tsc 三重验证 |
| 2 | 缺少 `expo-splash-screen` 依赖（SDK 57 声明原生启动屏的唯一规范途径） | 已用 `npx expo install` 安装 ~57.0.6 并配置插件参数 |

代码层面（TypeScript、功能逻辑、红线口径、持久化）未发现需要修复的问题。

## 五、遗留风险与说明

1. **本机无法出 APK**：检查机没有 Java 与 Android SDK，无法执行本地构建验证（`expo run:android` / `expo prebuild` 均不适用且不在本次任务范围）。打包需走 EAS Build 云构建或迁移到具备 JDK 17 + Android SDK 的环境，具体路径见后续打包文档。
2. **启动屏与图标的实机效果未验证**：splash 插件与 adaptiveIcon 仅在原生构建时生效，本次只能验证配置可解析；建议出包后在真机确认启动屏留白与图标裁切效果。
3. **adaptiveIcon 素材为 512×512**：满足"前景与背景同尺寸"的硬性约束、可正常打包，但 Expo 官方建议 1024×1024 以获得更佳的高密度屏效果，后续可考虑升级素材（非阻塞）。
4. **未做运行时 UI 走查**：本次为静态深度检查（代码阅读 + 类型 + 配置），未启动模拟器实测交互；从代码结构看五 Tab、三弹层、下拉刷新与持久化逻辑完整自洽。
5. **web 平台为隐式支持**：`platforms` 解析为 `["ios","android"]`，`web.favicon` 声明无害；如需 Web 演示可另行处理，不影响安卓打包。

## 六、结论

- 类型检查：**通过**（strict 模式 0 错误，修改后复验通过）；
- 功能完整性：**完整**（9 项学生端功能、免责声明、能力边界、AsyncStorage 持久化全部就位，与 project-facts.json 口径一致，红线扫描无违规）；
- app.json 打包就绪度：**已就绪**（本次补全 icon / adaptiveIcon / splash 插件 / favicon，expo-doctor 20/20 通过）；
- 阻塞项：无。唯一环境限制是本机不能出 APK，需按打包文档走云构建或换机构建。
