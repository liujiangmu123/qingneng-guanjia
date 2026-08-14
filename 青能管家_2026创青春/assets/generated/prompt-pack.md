# 青能管家 · 图片版 PPT 提示词包与质量标准

> 由 Fable 5 构建（2026-08-14）。用途：① 逐页文生图的权威英文提示词；② 成品逐页质检的评分标准；③ 任何页面重新生成时直接取用。
> 生成执行方：GPT Sol 子代理（GenerateImage，16:9）。工艺：图为底（无文字）、字为层（python-pptx 叠加精确中文）。

## 全局风格基线（每条提示词共用前缀）

```text
Modern editorial illustration for a premium startup pitch deck, flat geometric
shapes with subtle paper grain texture, generous negative space, sophisticated
and warm, muted ivory background #F7F2E8, deep forest ink #18231F, lime green
accent #B7F34A, coral accent #FF786A, cornflower blue accent #4C78E8, pine
green #2B6C55. Absolutely no text, no letters, no numbers, no typography, no
logos, no watermarks. Clean vector-like edges, balanced asymmetric composition,
soft ambient lighting. 16:9 widescreen.
```

**负面清单（必须写进每条提示词）**：no text, no letters, no numbers, no typography, no watermark, no photorealistic faces, no clutter。

## 逐页提示词（在全局前缀后追加）

| 页 | 主题 | 追加提示词（英文） | 叠字负空间 |
|---|---|---|---|
| 01 封面 | 宿舍夜景与能量 | A university dormitory building at dusk, grid of warmly lit windows, one window glowing lime green, thin luminous energy lines flowing from windows into a gentle stream toward the left, large calm ivory sky occupying the left 45% of frame | 左侧 45% 竖排标题区 |
| 02 问题 | 看不见的数据 | A wall of identical dark window panes partially covered by drifting ivory fog panels, one small analog meter dial hidden behind translucent layers, muted coral tension accent in one corner, right third of frame nearly empty ivory | 右侧 1/3 |
| 03 机会 | 校园群像与增长 | A wide campus skyline silhouette in pine green along the bottom edge, above it ascending abstract bar-like rounded pillars in lime and blue suggesting growth, scattered small dots as a young crowd, top half airy ivory | 顶部 1/2 横排 |
| 04 产品 | 四步桥接 | Four rounded geometric modules connected left-to-right by a flowing lime ribbon, each module a different abstract glyph (plug, wave, leaf, checkmark shapes built from pure geometry), floating over ivory, bottom quarter empty | 底部 1/4 |
| 05 学生体验 | 手机与一天 | A single oversized rounded phone silhouette slightly rotated, screen abstracted into calm stacked color bands (ivory, lime, pine), small sun and moon geometric icons orbiting, left 40% of frame open ivory | 左侧 40% |
| 06 学校价值 | 四层价值 | Four stacked horizontal translucent layers like sediment strata in ivory, lime, blue, coral, gently offset, a small pine-green university gate silhouette resting on top, right 35% kept empty | 右侧 35% |
| 07 行为闭环 | 环形流动 | One elegant continuous loop ribbon in lime green with five evenly spaced rounded nodes, orbiting around a small dormitory icon at center, subtle dotted orbit guides, generous ivory margins all around, bottom fifth empty | 环外四周与底部 |
| 08 差异化 | 象限与坐标 | A minimal four-quadrant field drawn with thin ink lines on ivory, three muted grey-green geometric tokens in three quadrants and one glowing lime rounded token in the upper right quadrant with soft halo, top strip empty | 顶部横条 |
| 09 商业模式 | 价值交换 | Two rounded shapes exchanging flowing ribbons: a pine-green institution block on the left sending a blue ribbon, a crowd of small ivory dots on the right returning a lime ribbon, circular coin-like geometry subtly embedded, bottom third empty | 底部 1/3 |
| 10 试点路线 | 阶梯前进 | Five ascending rounded stepping stones from lower left to upper right, first stone ivory, middle stones pine and blue, final stone glowing lime with a small flag-like geometric leaf, a thin dotted path connecting them, upper left sky empty | 左上 |
| 11 信任边界 | 盾与边界 | A large rounded shield outline built from thin ink strokes containing a soft lime heart-of-leaf geometry, surrounded by six small orbiting rounded badges, all inside a calm boundary ring, right 40% ivory | 右侧 40% |
| 12 行动召唤 | 黎明宿舍楼 | A single dormitory building at dawn, sky gradient from deep pine to warm ivory, windows beginning to light up lime one by one, a rising thin sun arc, wide empty warm sky occupying upper 50% | 上半部 |

## 叠字规范（python-pptx 层）

- 字体：Microsoft YaHei；标题 30—40pt 粗体，副标题/要点 13—16pt，页脚 8.5pt。
- 文字颜色：亮背景用墨绿 #18231F，暗背景用纸白 #FFFDF8；对比不足时垫 82%—92% 透明度的圆角色块（象牙或墨绿）。
- 每页页脚（固定）：`青能管家 · 2026创青春 · 产品数据为原型仿真，市场财务为模型测算`。
- 硬性数字口径：P03 全国普通高校 2,952 所、在校生 3,953.96 万；P09 第 3 年活跃 19 校、收入 200 万元、EBITDA +4.4 万元、SaaS 典型 8 万/校/年；P10 单楼试点 1.5—3 万/3 个月；场景名固定五个。禁止出现“已试点/已签约/已接入真实系统”。

## 质检评分（每页 5 项，须全部通过）

1. **无文字污染**：图内没有任何可辨识文字、字母、数字或乱码纹样；
2. **色板符合**：主色调落在品牌五色系内，无刺眼偏色；
3. **负空间到位**：约定的叠字区域干净可用，文字叠加后可读性优秀；
4. **家族感**：与相邻页风格一致（同插画语言、同颗粒质感）；
5. **隐喻准确**：视觉能支撑该页讲述内容，不跑题。

任一不过 → 用本包对应提示词重新生成（可追加一句针对缺陷的修正描述）。
