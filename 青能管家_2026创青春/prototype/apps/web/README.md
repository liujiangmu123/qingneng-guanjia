# 青能管家 · Web 交互原型

高校宿舍低碳生活服务平台的产品交互原型（2026 创青春参赛项目）。

> **诚实红线**：全站所有能耗、积分、异常、通知与活动效果均为**确定性原型仿真数据**，
> 未接入任何真实表计、校园系统或学生账户，不代表真实试点、签约或节能成效。
> 页面均保留“原型仿真数据”标注与数据边界声明。

## 技术栈

React 19 · Vite 8 · TypeScript · React Router 7 · Recharts · Motion · lucide-react

自包含、离线可演示：无后端、无 API 调用；演示状态存于浏览器 localStorage（键前缀 `qng:`）。

## 常用命令

```bash
npm run dev       # 本地开发
npm run build     # tsc -b && vite build
npm run lint      # oxlint
npm run preview   # 预览构建产物
```

## 路由

| 路径 | 说明 |
| --- | --- |
| `/welcome` | 演示进入页：选择演示身份（住宿学生 / 宿管员 / 后勤管理员）；首次访问自动跳转到此 |
| `/` | 首页（品牌叙事 + 双端入口，随身份自适应） |
| `/student` | 学生端仪表盘（仅住宿学生身份可见） |
| `/school` | 学校管理端（仅宿管员 / 后勤管理员身份可见） |
| `/notifications` | 通知中心：按场景与身份生成的提醒流，可筛选、标记已读 |
| `/report` | 周期报告：周报 / 月报视图，支持打印 / 导出 PDF（专用 print 样式） |
| `/data` | 数据与隐私边界说明 |
| `/settings` | 设置：提醒偏好、匿名昵称、减少动效、清除演示数据 |
| `*` | 品牌化 404 |

所有路由使用 `React.lazy` 按路由分割，配合品牌化加载骨架；
vendor 依赖（charts / motion / icons）单独分包。

## 目录结构

```
src/
  main.tsx              入口（BrowserRouter + 样式）
  App.tsx               路由与懒加载、身份门控、页面过渡
  index.css             样式清单（按序 @import styles/*）
  pages/                每个路由一个文件
  components/           共享组件（头部、页脚、卡片、图表配置、
                        Toast 载体、骨架屏、空状态、动效数字、开关等）
  state/                全局状态（身份/场景/设置/任务/复核/通知已读 + Toast）
  data/                 仿真数据：类型、6 场景生成器、通知与报告构建器
  lib/                  常量（碳因子、存储键、身份配置）、localStorage、
                        格式化与通用 Hook
  styles/               按“基础→布局→共享→页面→组件→响应式→打印”拆分的样式
```

## 演示状态持久化（localStorage）

`qng:role`、`qng:scenario`、`qng:settings`、`qng:tasks`、`qng:reviews`、
`qng:notifications-read`——刷新不丢；设置页“清除演示数据”一键重置并回到 `/welcome`。

## 可访问性与动效

- 完整键盘导航、`:focus-visible` 统一焦点样式、跳转链接、aria 标注；
- 尊重系统 `prefers-reduced-motion`，并提供站内“减少动效”开关
  （二者任一开启即跳过页面过渡、数字滚动与图表动画）。

## 口径说明

用电到碳排放的估算按 **0.4471 kgCO₂/kWh**（甘肃 2023 年电力平均排放因子）展示，
仅用于教育性演示，不用于任何碳交易或核算结论。
