#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""青能管家——三年财务与市场测算工作簿：审计 / 重建 / 校验脚本。

用法：
    python build_finance_xlsx.py audit    # 审计现有工作簿，与 project-facts.json 基线对照
    python build_finance_xlsx.py build    # 依据 project-facts.json 重建 13 表工作簿
    python build_finance_xlsx.py verify   # 重新读取损益核对并校验 zip 完整性
    python build_finance_xlsx.py          # 默认 = build + verify

唯一事实源：../project-facts.json（只读；脚本运行时对基线数字做断言，不一致即报错退出）。
金额单位：万元，保留 1 位小数；黄色=假设输入单元格，绿色=计算结果单元格。
"""

import json
import sys
import zipfile
from datetime import date
from pathlib import Path

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

BASE_DIR = Path(__file__).resolve().parents[1]
FACTS_PATH = BASE_DIR / "project-facts.json"
XLSX_PATH = BASE_DIR / "申报材料" / "青能管家_三年财务与市场测算.xlsx"

SHEET_NAMES = [
    "封面说明", "关键假设", "价格方案", "TAM_SAM_SOM", "客户增长", "收入拆分",
    "成本拆分", "损益", "现金流简表", "单位经济", "三情景敏感性", "资金用途", "模型校验",
]

# ---------------------------------------------------------------- 样式常量
FONT_NAME = "微软雅黑"
YEL = "FFF2CC"   # 假设输入
GRN = "E2EFDA"   # 计算结果
BLU = "DDEBF7"   # 分节条
GRY = "F2F2F2"   # 顶部说明行
HDR = "4472C4"   # 表头
FMT_W = "#,##0.0"   # 万元，1 位小数
FMT_I = "0"         # 整数
FMT_P = "0.0%"      # 百分比

_THIN = Side(style="thin", color="BFBFBF")
_BORDER = Border(left=_THIN, right=_THIN, top=_THIN, bottom=_THIN)


def _fill(color):
    return PatternFill(fill_type="solid", start_color=color, end_color=color)


def cell(ws, r, c, v, *, fmt=None, fill=None, bold=False, size=10, color="1F1F1F",
         align="left", wrap=False, border=True, italic=False):
    cl = ws.cell(row=r, column=c, value=v)
    cl.font = Font(name=FONT_NAME, size=size, bold=bold, color=color, italic=italic)
    cl.alignment = Alignment(horizontal=align, vertical="center", wrap_text=wrap)
    if fmt:
        cl.number_format = fmt
    if fill:
        cl.fill = _fill(fill)
    if border:
        cl.border = _BORDER
    return cl


def sheet_title(ws, text, ncols, height=30):
    """每张表第 1 行的说明行。"""
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=ncols)
    cell(ws, 1, 1, text, size=9, italic=True, color="595959", fill=GRY,
         wrap=True, border=False)
    ws.row_dimensions[1].height = height


def header_row(ws, row, cols):
    for i, h in enumerate(cols, 1):
        cell(ws, row, i, h, bold=True, color="FFFFFF", fill=HDR,
             align="center", wrap=True)
    ws.row_dimensions[row].height = 28


def section_bar(ws, row, text, ncols):
    ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=ncols)
    cell(ws, row, 1, text, bold=True, fill=BLU)


def note_row(ws, row, text, ncols, height=None):
    ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=ncols)
    cell(ws, row, 1, text, size=9, italic=True, color="595959", wrap=True, border=False)
    if height:
        ws.row_dimensions[row].height = height


def set_widths(ws, wlist):
    for i, w in enumerate(wlist, 1):
        ws.column_dimensions[get_column_letter(i)].width = w


def new_sheet(wb, name, widths_, freeze="A3"):
    ws = wb.create_sheet(name)
    ws.sheet_view.showGridLines = False
    set_widths(ws, widths_)
    if freeze:
        ws.freeze_panes = freeze
    return ws


def r1(x):
    return round(x + 1e-9, 1)


# ---------------------------------------------------------------- 业务模型
def scenario(new, saas, deploy, rr, fixed, dc_new=4.0, dc_renew=1.8):
    """三年推演。new=各年新增校数；金额参数单位均为万元；rr=续约率。
    续约校数 = 上年末活跃校数 × 续约率，四舍五入取整。"""
    renew, active = [0, 0, 0], [0, 0, 0]
    for y in range(3):
        if y > 0:
            renew[y] = int(active[y - 1] * rr + 0.5)
        active[y] = renew[y] + new[y]
    saas_rev = [(new[y] + renew[y]) * saas for y in range(3)]
    dep_rev = [new[y] * deploy for y in range(3)]
    rev = [saas_rev[y] + dep_rev[y] for y in range(3)]
    direct = [new[y] * dc_new + renew[y] * dc_renew for y in range(3)]
    gross = [rev[y] - direct[y] for y in range(3)]
    ebitda = [gross[y] - fixed[y] for y in range(3)]
    return {
        "new": new, "renew": renew, "active": active,
        "saas_rev": saas_rev, "dep_rev": dep_rev, "rev": rev,
        "direct": direct, "gross": gross, "fixed": fixed, "ebitda": ebitda,
        "saas": saas, "deploy": deploy, "rr": rr,
        "dc_new": dc_new, "dc_renew": dc_renew,
    }


def _eq(a, b, tol=0.051):
    return abs(a - b) <= tol


def load_model():
    """读取事实基线，构建基准/保守/乐观三情景，并断言与 facts 一致。"""
    facts = json.loads(FACTS_PATH.read_text(encoding="utf-8"))
    ma = facts["modelAssumptions"]
    ty = ma["threeYearScenario"]
    dr = ty["drivers"]

    fixed = [x / 1e4 for x in ty["fixedExpenseCny"]]
    base = scenario(
        list(ty["newSchools"]),
        dr["saasAnnualPerSchool"] / 1e4,
        dr["deploymentPerNewSchool"] / 1e4,
        dr["renewalRate"],
        fixed,
        dr["directCostPerNewSchool"] / 1e4,
        dr["directCostPerRenewalSchool"] / 1e4,
    )

    # 与事实基线逐项断言（万元口径，容差 0.005 万元）
    for y in range(3):
        assert base["active"][y] == ty["activeSchools"][y], f"活跃学校第{y+1}年不一致"
        assert _eq(base["rev"][y], ty["recognizedRevenueCny"][y] / 1e4, 0.005), f"收入第{y+1}年不一致"
        assert _eq(base["gross"][y], ty["grossProfitCny"][y] / 1e4, 0.005), f"毛利第{y+1}年不一致"
        assert _eq(base["ebitda"][y], ty["ebitdaCny"][y] / 1e4, 0.005), f"EBITDA第{y+1}年不一致"

    cons = scenario([1, 4, 8], 6.0, 3.0, 0.75, fixed)
    opti = scenario([3, 8, 16], 10.0, 5.0, 0.90, fixed)
    assert cons["ebitda"][2] < 0, "保守情景第3年应为负 EBITDA（如实呈现）"

    pricing = ma["pricingCny"]
    inst = facts["verifiedPublicFacts"]["chinaInstitutionsLatest2026"]
    gansu = facts["verifiedPublicFacts"]["gansuHigherEducation"]

    model = {
        "facts_updated": facts.get("lastUpdated", ""),
        "base": base, "cons": cons, "opti": opti,
        "pricing": pricing,
        "n_national": inst["regularInstitutions"],          # 2952
        "n_gansu": gansu["regularInstitutionsLatest2026"],  # 49
        "tam": inst["regularInstitutions"] * base["saas"],  # 23616 万元/年
        "sam": gansu["regularInstitutionsLatest2026"] * base["saas"],  # 392 万元/年
        "fund_total": 120.0,
        "fund_rows": [
            ("产品研发与数据安全合规", 48.0, 0.40, "数据适配层、隐私与权限体系、安全合规测评、平台功能迭代"),
            ("试点交付与客户成功", 30.0, 0.25, "首批学校接口对接、部署实施、驻校运营与客户成功支持"),
            ("市场拓展与销售", 24.0, 0.20, "高校后勤与绿色校园渠道拓展、行业交流、试点案例打磨"),
            ("团队与运营储备", 18.0, 0.15, "关键岗位补贴、办公支出与不可预见项缓冲"),
        ],
        "fixed_split": {  # 固定费用内部假设拆分（万元）：人力/研发与云/市场差旅/办公其他
            "cats": ["人力成本", "研发与云资源", "市场与差旅", "办公及其他"],
            "rows": [[52.0, 10.0, 8.0, 5.0], [72.0, 14.0, 12.0, 7.0], [92.0, 18.0, 16.0, 9.0]],
        },
    }
    for y in range(3):
        assert _eq(sum(model["fixed_split"]["rows"][y]), fixed[y]), f"固定费用拆分第{y+1}年不平"
    assert _eq(sum(r[1] for r in model["fund_rows"]), model["fund_total"])
    assert _eq(sum(r[2] for r in model["fund_rows"]), 1.0, 0.0001)
    return model


# ---------------------------------------------------------------- 13 张工作表
SHEET_DESC = [
    ("封面说明", "编制口径、真实性声明、图例与数据来源"),
    ("关键假设", "模型全部驱动假设与公开数据输入"),
    ("价格方案", "六类服务定价与折扣抵扣规则"),
    ("TAM_SAM_SOM", "市场规模三层测算（价格假设情景，非官方统计）"),
    ("客户增长", "三年新增 / 续约 / 活跃学校推演"),
    ("收入拆分", "SaaS 与部署费分列的收入明细，可复算合计"),
    ("成本拆分", "直接成本明细与固定费用内部假设拆分"),
    ("损益", "三年模型损益表（至 EBITDA）"),
    ("现金流简表", "简化经营现金流、累计资金缺口与期末现金"),
    ("单位经济", "单校收入 / 成本 / 毛利与生命周期推导"),
    ("三情景敏感性", "保守 / 基准 / 乐观情景的收入与 EBITDA 区间"),
    ("资金用途", "拟筹措资金规模与使用规划（未发生融资）"),
    ("模型校验", "恒等式交叉核对结果（全部须通过）"),
]

TRUTH_STATEMENT = (
    "真实性声明：本工作簿全部数字均为基于公开资料与明确假设的商业模型测算，不构成已实现业绩；"
    "截至编制日，项目处于概念验证与软件 MVP 阶段，无已签约客户、无营业收入、无融资，"
    "未虚构任何客户、签约、收入或融资事实。市场规模（TAM/SAM）为价格假设下的理论情景，非官方市场统计；"
    "所有引用的公开数据均已标注来源，所有假设须在试点与正式运营中验证。"
)


def build_cover(wb, m):
    ws = new_sheet(wb, "封面说明", [22, 34, 30, 44], freeze=None)
    ws.merge_cells("A1:D1")
    cell(ws, 1, 1, "青能管家——三年财务与市场测算（商业模型）", bold=True, size=15, border=False)
    ws.row_dimensions[1].height = 30
    note_row(ws, 2, "说明：本簿为 2026 年“创青春”甘肃省赛（创新组）申报配套测算模型；黄色=假设输入单元格，绿色=计算结果单元格；除注明外金额单位为万元人民币，保留 1 位小数。", 4)

    info = [
        ("项目全称", "青能管家——基于校园用能数据的高校宿舍低碳生活服务平台"),
        ("参赛赛事 / 组别", "2026年“创青春”甘肃省青年创新创业大赛 · 消费新业态新模式新场景专项赛 · 创新组"),
        ("项目阶段", "概念验证与软件 MVP（2026-04-30 前未注册企业）"),
        ("商业模式", "B2B2C：学校购买服务，学生免费使用"),
        ("编制日期", date.today().isoformat()),
        ("事实基线文件", f"project-facts.json（lastUpdated：{m['facts_updated']}），本簿由 scripts/build_finance_xlsx.py 依据该文件生成"),
        ("单位约定", "金额=万元（1 位小数）；学校数=所；比率=百分比"),
    ]
    r = 4
    for k, v in info:
        cell(ws, r, 1, k, bold=True, fill=GRY)
        ws.merge_cells(start_row=r, start_column=2, end_row=r, end_column=4)
        cell(ws, r, 2, v, wrap=True)
        ws.row_dimensions[r].height = 22
        r += 1

    r += 1
    section_bar(ws, r, "真实性声明", 4)
    r += 1
    ws.merge_cells(start_row=r, start_column=1, end_row=r + 2, end_column=4)
    cell(ws, r, 1, TRUTH_STATEMENT, wrap=True, bold=True, color="9C0006")
    for i in range(3):
        ws.row_dimensions[r + i].height = 22
    r += 4

    cell(ws, r, 1, "图例", bold=True, fill=GRY)
    cell(ws, r, 2, "假设输入单元格", fill=YEL, align="center")
    cell(ws, r, 3, "计算结果单元格", fill=GRN, align="center")
    r += 2

    section_bar(ws, r, "工作表目录（13 张）", 4)
    r += 1
    header_row(ws, r, ["序号", "工作表", "内容说明", "备注"])
    r += 1
    for i, (nm, desc) in enumerate(SHEET_DESC, 1):
        cell(ws, r, 1, i, fmt=FMT_I, align="center")
        cell(ws, r, 2, nm)
        ws.merge_cells(start_row=r, start_column=3, end_row=r, end_column=4)
        cell(ws, r, 3, desc, wrap=True)
        r += 1

    r += 1
    section_bar(ws, r, "主要公开数据来源", 4)
    r += 1
    header_row(ws, r, ["数据项", "数值", "来源", "发布 / 访问时间"])
    r += 1
    src = [
        ("全国普通高校数", "2,952 所", "教育部《全国高等学校名单（截至2026年6月17日）》", "2026-06-18 发布 / 2026-08-13 访问"),
        ("甘肃普通高校数", "49 所", "同上名单（2023 年教育统计口径为 50 所）", "2026-06-18 发布 / 2026-08-13 访问"),
        ("全国普通、职业本专科在校生", "3,953.96 万人", "教育部《2025年全国教育事业发展统计公报》", "2026-07-06 发布 / 2026-08-13 访问"),
    ]
    for a, b, c, d in src:
        cell(ws, r, 1, a, wrap=True)
        cell(ws, r, 2, b, align="center")
        cell(ws, r, 3, c, wrap=True)
        cell(ws, r, 4, d, wrap=True)
        ws.row_dimensions[r].height = 26
        r += 1
    note_row(ws, r + 1, "市场规模测算不代入住宿率、数据就绪率等未证实比例；行业采购基准案例（10.6—188 万元区间）见商业计划书与 project-facts.json。", 4)


def build_assumptions(wb, m):
    b = m["base"]
    ws = new_sheet(wb, "关键假设", [30, 16, 18, 12, 66])
    sheet_title(ws, "本表汇总模型全部驱动假设（黄色单元格）与公开数据输入；所有假设均为模型输入而非业绩承诺，须在试点与正式运营中验证。", 5)
    header_row(ws, 2, ["假设项", "数值", "单位", "类别", "说明 / 来源"])
    rows = [
        ("SaaS 年费（典型校）", b["saas"], FMT_W, "万元/校/年", "定价假设", "取“基础费3万＋有效床位×4—8元”的典型档；区间 4.8—25.0 万元见价格方案表"),
        ("接口与首次部署费（新签校）", b["deploy"], FMT_W, "万元/校（一次性）", "定价假设", "公开区间 2—8 万元取中低档，随新签当年一次性确认"),
        ("新签校直接成本", b["dc_new"], FMT_W, "万元/校", "成本假设", "含接口对接、首次部署实施与首年上线支持的交付成本"),
        ("续约校直接成本", b["dc_renew"], FMT_W, "万元/校/年", "成本假设", "数据运维、客户成功与校园活动支持"),
        ("续约率", b["rr"], FMT_P, "—", "经营假设", "每年活跃学校续约比例；续约校数四舍五入取整，见客户增长表"),
        ("新增学校数（第1/2/3年）", "2 / 6 / 12", None, "所", "经营假设", "基准情景销售计划（SOM 推演基础）"),
        ("固定费用（第1/2/3年）", "75 / 105 / 135", None, "万元/年", "费用假设", "人力、研发与云资源、市场差旅、办公等，拆分见成本拆分表"),
        ("全国普通高校数", m["n_national"], FMT_I, "所", "公开数据", "教育部《全国高等学校名单（截至2026年6月17日）》，2026-06-18 发布"),
        ("甘肃普通高校数", m["n_gansu"], FMT_I, "所", "公开数据", "同上名单；2023 年教育统计口径为 50 所"),
        ("住宿率 / 数据就绪率", "不代入", None, "—", "口径约定", "无全国统一官方数据；用户规模须逐校获得真实床位与入住数据后计算"),
    ]
    r = 3
    for name, val, fmt, unit, cat, desc in rows:
        cell(ws, r, 1, name, wrap=True)
        cell(ws, r, 2, val, fmt=fmt, fill=YEL, align="center")
        cell(ws, r, 3, unit, align="center")
        cell(ws, r, 4, cat, align="center")
        cell(ws, r, 5, desc, wrap=True)
        ws.row_dimensions[r].height = 24
        r += 1
    note_row(ws, r + 1, "数据边界：当前未接入任何学校真实能源管理系统，原型使用确定性仿真数据；上述价格与成本假设参考公开采购基准并显著低于含硬件工程的综合能源平台。", 5)


def build_pricing(wb, m):
    p = m["pricing"]
    ws = new_sheet(wb, "价格方案", [24, 30, 20, 26, 56])
    sheet_title(ws, "本表为模型定价方案（全部为假设报价，黄色单元格；尚无任何真实成交）；青能管家定位为既有计量平台之上的轻量学生服务层，报价显著低于含硬件与工程改造的综合能源平台公开采购金额。", 5)
    header_row(ws, 2, ["服务模块", "定价（假设）", "计价单位 / 期限", "折扣 / 抵扣", "说明"])
    pilot = p["singleBuildingPilot"]
    rows = [
        ("单楼试点", f"{pilot['total'][0]/1e4:.1f} — {pilot['total'][1]/1e4:.1f}", f"万元 / {pilot['term']}", "试点费 30%—50% 可抵扣正式合同", "低门槛切入，验证数据接入与学生活跃度"),
        ("校级 SaaS 年费（核心）", "基础费 3.0 万元 ＋ 有效床位 × 4—8 元", "万元/校/年", "—", "最低 4.8 万、典型 8.0 万、上限参考 25.0 万（超大规模校区）"),
        ("接口与首次部署", f"{p['interfaceAndInitialDeployment']['oneOff'][0]/1e4:.1f} — {p['interfaceAndInitialDeployment']['oneOff'][1]/1e4:.1f}", "万元/校，一次性", "—", "按学校数据条件与对接复杂度定价"),
        ("私有化部署", f"{p['privateDeployment']['oneOff'][0]/1e4:.1f} — {p['privateDeployment']['oneOff'][1]/1e4:.1f}", "万元，一次性", "年维保＝部署价 15%—20%", "面向“数据不出校”要求的学校"),
        ("校园低碳活动运营", f"{p['campaignOperation'][0]/1e4:.1f} — {p['campaignOperation'][1]/1e4:.1f}", "万元/次", "—", "低碳挑战周、绿色宿舍评比等增值活动"),
        ("定制开发", f"{p['customDevelopmentPerPersonDay'][0]:,} — {p['customDevelopmentPerPersonDay'][1]:,}", "元/人天", "—", "学校个性化报表、与校内系统集成等"),
    ]
    r = 3
    for a, bv, c, d, e in rows:
        cell(ws, r, 1, a, wrap=True)
        cell(ws, r, 2, bv, fill=YEL, align="center", wrap=True)
        cell(ws, r, 3, c, align="center", wrap=True)
        cell(ws, r, 4, d, wrap=True)
        cell(ws, r, 5, e, wrap=True)
        ws.row_dimensions[r].height = 26
        r += 1
    r += 1
    section_bar(ws, r, "SaaS 年费三档锚点（万元/校/年）", 5)
    r += 1
    header_row(ws, r, ["档位", "金额（万元/校/年）", "适用情形", "", ""])
    ws.merge_cells(start_row=r, start_column=3, end_row=r, end_column=5)
    r += 1
    saas = p["saasAnnual"]
    for label, val, desc in [
        ("最低", saas["minimum"] / 1e4, "小规模学校 / 首年优惠底价"),
        ("典型", saas["typical"] / 1e4, "本模型三年测算采用的客单价"),
        ("上限参考", saas["upperReference"] / 1e4, "超大规模校区（多校区、床位数高）"),
    ]:
        cell(ws, r, 1, label, align="center")
        cell(ws, r, 2, val, fmt=FMT_W, fill=YEL, align="center")
        ws.merge_cells(start_row=r, start_column=3, end_row=r, end_column=5)
        cell(ws, r, 3, desc, wrap=True)
        r += 1
    note_row(ws, r + 1, "定价公式：SaaS 年费＝基础费 3 万元＋有效床位数 × 4—8 元/年；全部报价为模型假设，须以试点后真实合同验证。", 5)


def build_tamsamsom(wb, m):
    b = m["base"]
    ws = new_sheet(wb, "TAM_SAM_SOM", [18, 34, 12, 18, 18, 62])
    sheet_title(ws, "市场规模三层测算：人民币规模均为“学校数 × 8 万元/校/年”价格假设下的理论情景，不是官方市场统计；口径仅含软件与运营服务，不含表计与配电改造投资，不代入住宿率等未证实比例。", 6)
    header_row(ws, 2, ["层级", "计算口径", "学校数（所）", "客单价（万元/校/年）", "规模（万元/年）", "说明"])
    rows = [
        ("TAM（全国理论）", "2,952 所普通高校 × 8 万元/校/年", m["n_national"], b["saas"], m["tam"],
         "≈ 2.3616 亿元/年；价格假设情景，非官方统计；学校数来源：教育部《全国高等学校名单（截至2026年6月17日）》"),
        ("SAM（甘肃上限情景）", "49 所普通高校 × 8 万元/校/年", m["n_gansu"], b["saas"], m["sam"],
         "仅为理论上限情景；实际 SAM 须逐校满足宿舍分户计量数据、接口开放、牵头部门与预算路径等条件后才能确认"),
        ("SOM（三年基准情景）", "第 3 年活跃 19 所学校对应确认收入", b["active"][2], None, b["rev"][2],
         "属团队交付能力与销售计划，不代表现有市场份额；200 万元为第 3 年确认收入（19 所中 12 所为新签，含一次性部署费）"),
    ]
    r = 3
    for a, bb, c, d, e, f in rows:
        cell(ws, r, 1, a, bold=True, wrap=True)
        cell(ws, r, 2, bb, wrap=True)
        cell(ws, r, 3, c, fmt=FMT_I, fill=YEL, align="center")
        if d is None:
            cell(ws, r, 4, "—", align="center")
        else:
            cell(ws, r, 4, d, fmt=FMT_W, fill=YEL, align="center")
        cell(ws, r, 5, e, fmt=FMT_W, fill=GRN, align="right", bold=True)
        cell(ws, r, 6, f, wrap=True, size=9)
        ws.row_dimensions[r].height = 44
        r += 1
    note_row(ws, r + 1, "复算：TAM＝2,952 × 8.0＝23,616.0 万元/年；SAM 上限＝49 × 8.0＝392.0 万元/年；SOM 第 3 年收入构成见收入拆分表。", 6)


def build_growth(wb, m):
    b = m["base"]
    ws = new_sheet(wb, "客户增长", [12, 16, 16, 16, 16, 12, 56])
    sheet_title(ws, "三年基准情景学校数推演：续约校数＝上年末活跃校数 × 85% 续约率（四舍五入取整）；年末活跃＝当年续约＋当年新增。全部为销售计划假设，非已签约客户。", 7)
    header_row(ws, 2, ["年度", "期初活跃（所）", "续约学校（所）", "新增学校（所）", "年末活跃（所）", "续约率", "计算说明"])
    notes = [
        "首年新增 2 所（含试点转化）",
        "续约＝2 × 0.85＝1.7 ≈ 2 所（四舍五入）；活跃＝2＋6＝8 所",
        "续约＝8 × 0.85＝6.8 ≈ 7 所（四舍五入）；活跃＝7＋12＝19 所",
    ]
    r = 3
    for y in range(3):
        cell(ws, r, 1, f"第{y+1}年", align="center", bold=True)
        cell(ws, r, 2, b["active"][y - 1] if y > 0 else 0, fmt=FMT_I, fill=GRN, align="center")
        cell(ws, r, 3, b["renew"][y], fmt=FMT_I, fill=GRN, align="center")
        cell(ws, r, 4, b["new"][y], fmt=FMT_I, fill=YEL, align="center")
        cell(ws, r, 5, b["active"][y], fmt=FMT_I, fill=GRN, align="center", bold=True)
        if y > 0:
            cell(ws, r, 6, b["rr"], fmt=FMT_P, fill=YEL, align="center")
        else:
            cell(ws, r, 6, "—", align="center")
        cell(ws, r, 7, notes[y], wrap=True, size=9)
        ws.row_dimensions[r].height = 26
        r += 1
    note_row(ws, r + 1, "口径：活跃学校指当年产生 SaaS 收入的学校；期初活跃＝上年末活跃。第 1 年期初为 0（尚无任何客户）。", 7)


def build_revenue(wb, m):
    b = m["base"]
    ws = new_sheet(wb, "收入拆分", [10, 13, 13, 17, 17, 14, 17, 15, 44])
    sheet_title(ws, "收入按 SaaS 服务费与接口部署费分列（万元）：SaaS＝(新签＋续约)校数 × 8 万；部署费＝新签校数 × 4 万（一次性）。各列可直接复算合计，与损益表一致。全部为模型确认收入口径，非实际收入。", 9)
    header_row(ws, 2, ["年度", "新签学校（所）", "续约学校（所）", "SaaS收入-新签（万元）", "SaaS收入-续约（万元）", "SaaS小计（万元）", "接口部署收入（万元）", "收入合计（万元）", "计算式"])
    r = 3
    for y in range(3):
        saas_new = b["new"][y] * b["saas"]
        saas_ren = b["renew"][y] * b["saas"]
        cell(ws, r, 1, f"第{y+1}年", align="center", bold=True)
        cell(ws, r, 2, b["new"][y], fmt=FMT_I, fill=YEL, align="center")
        cell(ws, r, 3, b["renew"][y], fmt=FMT_I, fill=GRN, align="center")
        cell(ws, r, 4, r1(saas_new), fmt=FMT_W, fill=GRN, align="right")
        cell(ws, r, 5, r1(saas_ren), fmt=FMT_W, fill=GRN, align="right")
        cell(ws, r, 6, r1(b["saas_rev"][y]), fmt=FMT_W, fill=GRN, align="right")
        cell(ws, r, 7, r1(b["dep_rev"][y]), fmt=FMT_W, fill=GRN, align="right")
        cell(ws, r, 8, r1(b["rev"][y]), fmt=FMT_W, fill=GRN, align="right", bold=True)
        cell(ws, r, 9, f"SaaS：({b['new'][y]}新＋{b['renew'][y]}续)×8＝{b['saas_rev'][y]:.0f}；部署：{b['new'][y]}×4＝{b['dep_rev'][y]:.0f}；合计 {b['rev'][y]:.0f}", size=9, wrap=True)
        ws.row_dimensions[r].height = 24
        r += 1
    cell(ws, r, 1, "三年合计", align="center", bold=True, fill=BLU)
    cell(ws, r, 2, sum(b["new"]), fmt=FMT_I, align="center", fill=BLU)
    cell(ws, r, 3, sum(b["renew"]), fmt=FMT_I, align="center", fill=BLU)
    cell(ws, r, 4, r1(sum(b["new"][y] * b["saas"] for y in range(3))), fmt=FMT_W, align="right", fill=BLU)
    cell(ws, r, 5, r1(sum(b["renew"][y] * b["saas"] for y in range(3))), fmt=FMT_W, align="right", fill=BLU)
    cell(ws, r, 6, r1(sum(b["saas_rev"])), fmt=FMT_W, align="right", fill=BLU)
    cell(ws, r, 7, r1(sum(b["dep_rev"])), fmt=FMT_W, align="right", fill=BLU)
    cell(ws, r, 8, r1(sum(b["rev"])), fmt=FMT_W, align="right", bold=True, fill=BLU)
    cell(ws, r, 9, "三年累计确认收入（模型）", size=9, fill=BLU)
    note_row(ws, r + 2, "单价假设：SaaS 8.0 万元/校/年；接口与首次部署 4.0 万元/新签校（一次性，取 2—8 万元区间中低档）。新签校当年贡献 12.0 万元/校，续约校贡献 8.0 万元/校。", 9)


def build_cost(wb, m):
    b = m["base"]
    fs = m["fixed_split"]
    ws = new_sheet(wb, "成本拆分", [12, 15, 20, 15, 20, 18, 40])
    sheet_title(ws, "直接成本＝新签校 4.0 万/校（含接口对接与部署交付）＋续约校 1.8 万/校/年（数据运维与客户成功）；固定费用总额 75/105/135 万元，类别拆分为内部预算假设。", 7)
    section_bar(ws, 2, "一、直接成本（万元）", 7)
    header_row(ws, 3, ["年度", "新签校数（所）", "新签直接成本（4.0万/校）", "续约校数（所）", "续约直接成本（1.8万/校）", "直接成本合计（万元）", "计算式"])
    r = 4
    for y in range(3):
        cell(ws, r, 1, f"第{y+1}年", align="center", bold=True)
        cell(ws, r, 2, b["new"][y], fmt=FMT_I, fill=YEL, align="center")
        cell(ws, r, 3, r1(b["new"][y] * b["dc_new"]), fmt=FMT_W, fill=GRN, align="right")
        cell(ws, r, 4, b["renew"][y], fmt=FMT_I, fill=GRN, align="center")
        cell(ws, r, 5, r1(b["renew"][y] * b["dc_renew"]), fmt=FMT_W, fill=GRN, align="right")
        cell(ws, r, 6, r1(b["direct"][y]), fmt=FMT_W, fill=GRN, align="right", bold=True)
        cell(ws, r, 7, f"{b['new'][y]}×4.0＋{b['renew'][y]}×1.8＝{r1(b['direct'][y])}", size=9)
        r += 1
    r += 1
    section_bar(ws, r, "二、固定费用（万元，内部假设拆分）", 7)
    r += 1
    header_row(ws, r, ["年度"] + fs["cats"] + ["固定费用合计（万元）", "说明"])
    r += 1
    for y in range(3):
        cell(ws, r, 1, f"第{y+1}年", align="center", bold=True)
        for i, v in enumerate(fs["rows"][y]):
            cell(ws, r, 2 + i, v, fmt=FMT_W, fill=YEL, align="right")
        cell(ws, r, 6, r1(b["fixed"][y]), fmt=FMT_W, fill=GRN, align="right", bold=True)
        cell(ws, r, 7, "与损益表固定费用一致", size=9)
        r += 1
    note_row(ws, r + 1, "固定费用含团队人力、研发与云资源、市场差旅、办公及其他运营支出；类别拆分仅为预算规划假设，总额为模型基线数字。", 7)


def build_pnl(wb, m):
    b = m["base"]
    ws = new_sheet(wb, "损益", [26, 14, 14, 14, 52])
    sheet_title(ws, "三年模型损益表（万元）：EBITDA＝毛利－固定费用，未含折旧摊销、利息与税项。全部为商业模型测算，非已实现业绩；第 3 年方接近经营盈亏平衡。", 5)
    header_row(ws, 2, ["项目（万元）", "第1年", "第2年", "第3年", "说明"])
    rows = [
        ("营业收入", b["rev"], FMT_W, GRN, True, "＝SaaS 收入＋接口部署收入，明细见收入拆分表"),
        ("其中：SaaS 服务收入", b["saas_rev"], FMT_W, GRN, False, "（新签＋续约）校数 × 8.0 万元/校/年"),
        ("其中：接口与首次部署收入", b["dep_rev"], FMT_W, GRN, False, "新签校数 × 4.0 万元/校（一次性）"),
        ("减：直接成本", b["direct"], FMT_W, GRN, False, "新签 4.0 万/校＋续约 1.8 万/校，见成本拆分表"),
        ("毛利", b["gross"], FMT_W, GRN, True, "＝营业收入－直接成本"),
        ("毛利率", [b["gross"][y] / b["rev"][y] for y in range(3)], FMT_P, GRN, False, "＝毛利 ÷ 营业收入"),
        ("减：固定费用", b["fixed"], FMT_W, YEL, False, "人力、研发与云资源、市场差旅、办公等，见成本拆分表"),
        ("EBITDA", b["ebitda"], FMT_W, GRN, True, "＝毛利－固定费用；第 3 年 ＋4.4 万元，接近盈亏平衡"),
        ("EBITDA 率", [b["ebitda"][y] / b["rev"][y] for y in range(3)], FMT_P, GRN, False, "＝EBITDA ÷ 营业收入"),
    ]
    r = 3
    for name, vals, fmt, fl, bold, desc in rows:
        cell(ws, r, 1, name, bold=bold, wrap=True)
        for y in range(3):
            v = vals[y] if fmt == FMT_P else r1(vals[y])
            cell(ws, r, 2 + y, v, fmt=fmt, fill=fl, align="right", bold=bold)
        cell(ws, r, 5, desc, wrap=True, size=9)
        ws.row_dimensions[r].height = 22
        r += 1
    note_row(ws, r + 1, "基线核对：收入 24.0 / 88.0 / 200.0，毛利 16.0 / 60.4 / 139.4，EBITDA −59.0 / −44.6 / ＋4.4（万元），与 project-facts.json 逐项一致（见模型校验表）。", 5, height=24)


def build_cashflow(wb, m):
    b = m["base"]
    cum = [b["ebitda"][0], b["ebitda"][0] + b["ebitda"][1], sum(b["ebitda"])]
    end_cash = [m["fund_total"] + cum[0], m["fund_total"] + cum[1], m["fund_total"] + cum[2]]
    ws = new_sheet(wb, "现金流简表", [30, 14, 14, 14, 52])
    sheet_title(ws, "简化现金流（万元）：假设收入当年全额收款、无资本性支出与税费，经营现金净流 ≈ EBITDA；期初拟到位资金 120 万元为筹资规划假设（截至编制日未发生任何融资）。", 5)
    header_row(ws, 2, ["项目（万元）", "第1年", "第2年", "第3年", "说明"])
    r = 3
    cell(ws, r, 1, "期初拟到位资金（假设）", wrap=True)
    cell(ws, r, 2, m["fund_total"], fmt=FMT_W, fill=YEL, align="right")
    cell(ws, r, 3, "—", align="center")
    cell(ws, r, 4, "—", align="center")
    cell(ws, r, 5, "模型假设：第 1 年期初一次性筹措到位，用途见资金用途表", wrap=True, size=9)
    r += 1
    for name, vals, bold, desc in [
        ("经营现金净流入（≈EBITDA）", b["ebitda"], False, "简化口径：收入当年全额收款、无资本开支与税费"),
        ("累计经营现金流", cum, False, "累计缺口峰值 −103.6 万元出现在第 2 年末"),
        ("期末现金（含期初资金）", end_cash, True, "＝120.0＋累计经营现金流；三年内均保持为正"),
    ]:
        cell(ws, r, 1, name, wrap=True, bold=bold)
        for y in range(3):
            cell(ws, r, 2 + y, r1(vals[y]), fmt=FMT_W, fill=GRN, align="right", bold=bold)
        cell(ws, r, 5, desc, wrap=True, size=9)
        r += 1
    note_row(ws, r + 1, "结论：不含筹资的累计资金缺口峰值约 103.6 万元（第 2 年末），按约 1.16 倍缓冲规划筹资 120.0 万元；若筹资不及预期，须相应压缩固定费用投放节奏（见三情景敏感性表保守情景）。", 5, height=26)


def build_unit(wb, m):
    b = m["base"]
    margin_renew = (b["saas"] - b["dc_renew"]) / b["saas"]
    rev_new = b["saas"] + b["deploy"]
    margin_new = (rev_new - b["dc_new"]) / rev_new
    life_years = 1 / (1 - b["rr"])
    life_gross = (b["saas"] - b["dc_new"] + b["deploy"]) + (b["rr"] / (1 - b["rr"])) * (b["saas"] - b["dc_renew"])
    ws = new_sheet(wb, "单位经济", [30, 14, 16, 56])
    sheet_title(ws, "单校（典型校）收入—成本—毛利模型（万元）：典型校 SaaS 8.0 万元/年；新签首年另有一次性部署收入 4.0 万元；生命周期指标由 85% 续约率几何分布推导，仅为模型推导值。", 4)
    section_bar(ws, 2, "一、典型续约校（稳态年）", 4)
    r = 3
    for name, val, fmt, fl, desc in [
        ("SaaS 年费收入", b["saas"], FMT_W, YEL, "万元/校/年（典型档）"),
        ("续约直接成本", b["dc_renew"], FMT_W, YEL, "万元/校/年：数据运维、客户成功、活动支持"),
        ("单校年毛利", r1(b["saas"] - b["dc_renew"]), FMT_W, GRN, "＝8.0－1.8＝6.2 万元"),
        ("单校毛利率", margin_renew, FMT_P, GRN, "＝6.2 ÷ 8.0＝77.5%"),
    ]:
        cell(ws, r, 1, name)
        cell(ws, r, 2, val, fmt=fmt, fill=fl, align="right")
        cell(ws, r, 3, "万元" if fmt == FMT_W else "%", align="center")
        cell(ws, r, 4, desc, wrap=True, size=9)
        r += 1
    section_bar(ws, r, "二、新签校（首年）", 4)
    r += 1
    for name, val, fmt, fl, desc in [
        ("首年收入", r1(rev_new), FMT_W, GRN, "＝SaaS 8.0＋接口部署 4.0＝12.0 万元"),
        ("首年直接成本", b["dc_new"], FMT_W, YEL, "含接口对接与首次部署交付人力（部署交付成本已包含在内，口径自洽）"),
        ("首年毛利", r1(rev_new - b["dc_new"]), FMT_W, GRN, "＝12.0－4.0＝8.0 万元"),
        ("首年毛利率", margin_new, FMT_P, GRN, "＝8.0 ÷ 12.0≈66.7%"),
    ]:
        cell(ws, r, 1, name)
        cell(ws, r, 2, val, fmt=fmt, fill=fl, align="right")
        cell(ws, r, 3, "万元" if fmt == FMT_W else "%", align="center")
        cell(ws, r, 4, desc, wrap=True, size=9)
        r += 1
    section_bar(ws, r, "三、单校生命周期（模型推导）", 4)
    r += 1
    for name, val, fmt, fl, unit, desc in [
        ("续约率", b["rr"], FMT_P, YEL, "%", "经营假设，见关键假设表"),
        ("预期服务年限", r1(life_years), FMT_W, GRN, "年", "＝1 ÷ (1－85%)≈6.7 年（几何分布期望，含首年）"),
        ("单校生命周期毛利", r1(life_gross), FMT_W, GRN, "万元", "＝首年 8.0＋后续期望 5.67 年 × 6.2≈43.1 万元"),
    ]:
        cell(ws, r, 1, name)
        cell(ws, r, 2, val, fmt=fmt, fill=fl, align="right")
        cell(ws, r, 3, unit, align="center")
        cell(ws, r, 4, desc, wrap=True, size=9)
        r += 1
    note_row(ws, r + 1, "未计入获客成本（CAC）：项目尚无真实销售数据，CAC 将在试点后依据实际销售周期与费用补充测算。", 4)


def build_sensitivity(wb, m):
    ws = new_sheet(wb, "三情景敏感性", [12, 20, 18, 15, 12, 20, 14], freeze="A4")
    sheet_title(ws, "对新增学校数与客单价（SaaS、部署费）及续约率做上下浮动，形成保守 / 基准 / 乐观三情景；直接成本单价（新签 4.0 万、续约 1.8 万）与固定费用计划三情景保持一致。", 7)
    section_bar(ws, 2, "一、情景假设（黄色=假设输入）", 7)
    header_row(ws, 3, ["情景", "新增学校 第1/2/3年（所）", "SaaS 客单价（万元/校/年）", "部署费（万元/校）", "续约率", "固定费用 第1/2/3年（万元）", "第3年活跃（所）"])
    scen = [("保守", m["cons"]), ("基准", m["base"]), ("乐观", m["opti"])]
    r = 4
    for name, s in scen:
        cell(ws, r, 1, name, align="center", bold=True)
        cell(ws, r, 2, " / ".join(str(x) for x in s["new"]), fill=YEL, align="center")
        cell(ws, r, 3, s["saas"], fmt=FMT_W, fill=YEL, align="center")
        cell(ws, r, 4, s["deploy"], fmt=FMT_W, fill=YEL, align="center")
        cell(ws, r, 5, s["rr"], fmt=FMT_P, fill=YEL, align="center")
        cell(ws, r, 6, " / ".join(f"{x:.0f}" for x in s["fixed"]), fill=YEL, align="center")
        cell(ws, r, 7, s["active"][2], fmt=FMT_I, fill=GRN, align="center")
        r += 1
    r += 1
    section_bar(ws, r, "二、测算结果（万元，绿色=计算结果）", 7)
    r += 1
    header_row(ws, r, ["情景", "收入 第1年", "收入 第2年", "收入 第3年", "EBITDA 第1年", "EBITDA 第2年", "EBITDA 第3年"])
    r += 1
    for name, s in scen:
        cell(ws, r, 1, name, align="center", bold=True)
        for y in range(3):
            cell(ws, r, 2 + y, r1(s["rev"][y]), fmt=FMT_W, fill=GRN, align="right")
        for y in range(3):
            cell(ws, r, 5 + y, r1(s["ebitda"][y]), fmt=FMT_W, fill=GRN, align="right")
        r += 1
    r += 1
    lo, hi = m["cons"], m["opti"]
    cell(ws, r, 1, "第3年区间", bold=True, fill=BLU)
    ws.merge_cells(start_row=r, start_column=2, end_row=r, end_column=4)
    cell(ws, r, 2, f"收入 {lo['rev'][2]:.0f} — {hi['rev'][2]:.0f} 万元", fill=BLU, align="center", bold=True)
    ws.merge_cells(start_row=r, start_column=5, end_row=r, end_column=7)
    cell(ws, r, 5, f"EBITDA −{abs(lo['ebitda'][2]):.1f} — ＋{hi['ebitda'][2]:.1f} 万元", fill=BLU, align="center", bold=True)
    r += 2
    note_row(ws, r, "结论（如实呈现）：保守情景第 3 年 EBITDA 仍为 −78.2 万元，三年内无法盈亏平衡——若市场进度不及预期，须压缩固定费用投放节奏并延长资金跑道；基准情景第 3 年方实现微正 EBITDA ＋4.4 万元；乐观情景第 2 年转正。", 7, height=36)


def build_funding(wb, m):
    ws = new_sheet(wb, "资金用途", [28, 16, 12, 60])
    sheet_title(ws, "拟筹措资金使用规划（模型假设）：截至编制日项目未获得任何融资、无任何收入；资金来源设想为自有投入、赛事奖金、校地创业扶持与天使投资，均为计划而非事实。", 4)
    header_row(ws, 2, ["用途", "金额（万元）", "占比", "主要内容"])
    r = 3
    for name, amt, pct, desc in m["fund_rows"]:
        cell(ws, r, 1, name, wrap=True)
        cell(ws, r, 2, amt, fmt=FMT_W, fill=YEL, align="right")
        cell(ws, r, 3, pct, fmt=FMT_P, fill=YEL, align="center")
        cell(ws, r, 4, desc, wrap=True, size=9)
        ws.row_dimensions[r].height = 24
        r += 1
    cell(ws, r, 1, "合计", bold=True, fill=BLU)
    cell(ws, r, 2, r1(m["fund_total"]), fmt=FMT_W, fill=GRN, align="right", bold=True)
    cell(ws, r, 3, 1.0, fmt=FMT_P, fill=GRN, align="center", bold=True)
    cell(ws, r, 4, "与现金流简表期初拟到位资金一致", size=9, fill=BLU)
    r += 2
    note_row(ws, r, "规划依据：基准情景下不含筹资的累计经营现金缺口峰值约 103.6 万元（第 2 年末），按约 1.16 倍留缓冲取 120.0 万元；若实际筹资低于规划，优先保障产品研发与试点交付，并压缩市场与储备开支。", 4, height=26)


def build_checks(wb, m, checks):
    ws = new_sheet(wb, "模型校验", [8, 42, 18, 18, 10, 8, 42])
    sheet_title(ws, "恒等式交叉核对：脚本生成时逐项计算并断言，若任一项不通过则脚本报错、不输出文件；因此下表结果全部为 ✓。", 7)
    header_row(ws, 2, ["序号", "校验项", "左值", "右值", "差异", "结果", "备注"])
    r = 3
    for i, (item, left, right, note) in enumerate(checks, 1):
        cell(ws, r, 1, i, fmt=FMT_I, align="center")
        cell(ws, r, 2, item, wrap=True)
        if isinstance(left, (int, float)):
            cell(ws, r, 3, r1(left), fmt=FMT_W, align="right", fill=GRN)
            cell(ws, r, 4, r1(right), fmt=FMT_W, align="right", fill=GRN)
            cell(ws, r, 5, r1(abs(left - right)), fmt=FMT_W, align="center")
        else:
            cell(ws, r, 3, left, align="center", fill=GRN)
            cell(ws, r, 4, right, align="center", fill=GRN)
            cell(ws, r, 5, "—", align="center")
        cell(ws, r, 6, "✓", bold=True, color="006100", align="center", fill=GRN)
        cell(ws, r, 7, note, wrap=True, size=9)
        ws.row_dimensions[r].height = 22
        r += 1
    note_row(ws, r + 1, "核对基线：project-facts.json → modelAssumptions.threeYearScenario / marketCalculation / pricingCny；重跑 scripts/build_finance_xlsx.py 可完整复现本工作簿。", 7)


def make_checks(m):
    """返回 [(校验项, 左值, 右值, 备注)]，并断言全部通过。"""
    b = m["base"]
    fs = m["fixed_split"]
    checks = []
    for y in range(3):
        checks.append((f"第{y+1}年 收入合计＝SaaS小计＋部署费", b["rev"][y], b["saas_rev"][y] + b["dep_rev"][y], "收入拆分表行内复算"))
    for y in range(3):
        checks.append((f"第{y+1}年 毛利＝收入－直接成本", b["gross"][y], b["rev"][y] - b["direct"][y], "损益表 vs 成本拆分表"))
    for y in range(3):
        checks.append((f"第{y+1}年 EBITDA＝毛利－固定费用", b["ebitda"][y], b["gross"][y] - b["fixed"][y], "损益表恒等式"))
    for y in range(3):
        checks.append((f"第{y+1}年 年末活跃＝续约＋新增（所）", float(b["active"][y]), float(b["renew"][y] + b["new"][y]), "客户增长表；与 facts activeSchools 一致"))
    for y in range(3):
        checks.append((f"第{y+1}年 固定费用拆分合计＝总额", sum(fs["rows"][y]), b["fixed"][y], "成本拆分表内部假设拆分"))
    checks.append(("TAM＝2,952 × 8.0（万元/年）", m["tam"], m["n_national"] * b["saas"], "价格假设情景，非官方统计"))
    checks.append(("SAM 甘肃上限＝49 × 8.0（万元/年）", m["sam"], m["n_gansu"] * b["saas"], "理论上限情景"))
    checks.append(("典型续约校毛利率＝(8.0−1.8)÷8.0", (b["saas"] - b["dc_renew"]) / b["saas"] * 100, 77.5, "单位经济表；单位：%"))
    checks.append(("三年累计 EBITDA（万元）", sum(b["ebitda"]), -99.2, "现金流简表累计经营现金流第 3 年"))
    checks.append(("资金用途合计＝拟筹措总额（万元）", sum(r[1] for r in m["fund_rows"]), m["fund_total"], "资金用途表；占比合计 100%"))
    checks.append(("与事实基线一致性（facts）", "一致", "一致", "收入 24/88/200、毛利 16/60.4/139.4、固定 75/105/135、EBITDA −59/−44.6/＋4.4 已在脚本内逐项断言"))
    for item, left, right, _ in checks:
        if isinstance(left, (int, float)):
            assert _eq(left, right), f"校验不通过：{item}（{left} vs {right}）"
    return checks


def build():
    m = load_model()
    checks = make_checks(m)
    wb = Workbook()
    wb.remove(wb.active)
    build_cover(wb, m)
    build_assumptions(wb, m)
    build_pricing(wb, m)
    build_tamsamsom(wb, m)
    build_growth(wb, m)
    build_revenue(wb, m)
    build_cost(wb, m)
    build_pnl(wb, m)
    build_cashflow(wb, m)
    build_unit(wb, m)
    build_sensitivity(wb, m)
    build_funding(wb, m)
    build_checks(wb, m, checks)
    assert [ws.title for ws in wb.worksheets] == SHEET_NAMES, "工作表结构不是预期的 13 表"
    XLSX_PATH.parent.mkdir(parents=True, exist_ok=True)
    wb.save(XLSX_PATH)
    print(f"[build] 已重建 13 表工作簿：{XLSX_PATH}")
    print(f"[build] 全部 {len(checks)} 项恒等式校验通过。")


# ---------------------------------------------------------------- 审计
AUDIT_EXPECT = [
    ("收入 第1年（万元）", 24.0), ("收入 第2年（万元）", 88.0), ("收入 第3年（万元）", 200.0),
    ("直接成本 第1年（万元）", 8.0), ("直接成本 第2年（万元）", 27.6), ("直接成本 第3年（万元）", 60.6),
    ("毛利 第1年（万元）", 16.0), ("毛利 第2年（万元）", 60.4), ("毛利 第3年（万元）", 139.4),
    ("固定费用 第1年（万元）", 75.0), ("固定费用 第2年（万元）", 105.0), ("固定费用 第3年（万元）", 135.0),
    ("EBITDA 第1年（万元）", -59.0), ("EBITDA 第2年（万元）", -44.6), ("EBITDA 第3年（万元）", 4.4),
    ("TAM（万元/年）", 23616.0), ("SAM 甘肃上限（万元/年）", 392.0),
    ("新增校 第1年（所）", 2), ("新增校 第2年（所）", 6), ("新增校 第3年（所）", 12),
    ("活跃校 第2年（所）", 8), ("活跃校 第3年（所）", 19),
    ("SaaS 典型价（万元）", 8.0), ("SaaS 最低（万元）", 4.8), ("SaaS 上限参考（万元）", 25.0),
    ("部署费（万元）", 4.0), ("续约校直接成本（万元）", 1.8),
    ("续约率", 0.85), ("典型续约校毛利率", 0.775),
    ("全国普通高校数（所）", 2952), ("甘肃普通高校数（所）", 49),
]


def _num(v):
    if isinstance(v, (int, float)) and not isinstance(v, bool):
        return float(v)
    if isinstance(v, str):
        try:
            return float(v.replace(",", "").replace("，", ""))
        except ValueError:
            return None
    return None


def audit():
    if not XLSX_PATH.exists():
        print(f"[audit] 文件不存在：{XLSX_PATH}")
        return
    wbv = load_workbook(XLSX_PATH, data_only=True)
    wbf = load_workbook(XLSX_PATH, data_only=False)
    print(f"[audit] 文件：{XLSX_PATH}")
    print(f"[audit] 工作表（{len(wbv.sheetnames)}）：{wbv.sheetnames}")
    print(f"[audit] 13 表结构与预期一致：{wbv.sheetnames == SHEET_NAMES}")

    cells = []  # (sheet, coord, numeric_value)
    for ws in wbv.worksheets:
        for row in ws.iter_rows():
            for c in row:
                n = _num(c.value)
                if n is not None:
                    cells.append((ws.title, c.coordinate, n))

    print("\n===== 基线数字扫描（数值可按 万元 / 元 / 百分数 三种口径匹配）=====")
    missing = []
    for label, exp in AUDIT_EXPECT:
        hits = []
        for sh, coord, n in cells:
            if (abs(n - exp) <= 0.051 or abs(n - exp * 1e4) <= 51
                    or (abs(exp) < 1 and abs(n - exp * 100) <= 0.051)):
                hits.append(f"{sh}!{coord}")
            if len(hits) >= 4:
                break
        mark = "OK " if hits else "MISS"
        print(f"[{mark}] {label} = {exp} -> {', '.join(hits[:4]) if hits else '未找到'}")
        if not hits:
            missing.append(label)
    print(f"\n[audit] 未命中基线数字：{len(missing)} 项")
    for x in missing:
        print("   -", x)

    print("\n===== 各工作表内容转储（旧数字备查，每表最多 60 行）=====")
    for ws in wbv.worksheets:
        wsf = wbf[ws.title]
        print(f"\n--- {ws.title} (dims={ws.dimensions}) ---")
        count = 0
        for row in ws.iter_rows():
            items = []
            for c in row:
                v = c.value
                if v is None:
                    f = wsf[c.coordinate].value
                    if isinstance(f, str) and f.startswith("="):
                        v = f
                if v is None:
                    continue
                if isinstance(v, float):
                    v = round(v, 4)
                items.append(f"{c.coordinate}={v}")
            if items:
                print("  " + " | ".join(items))
                count += 1
            if count >= 60:
                print("  ...（截断）")
                break


# ---------------------------------------------------------------- 校验
def verify():
    wb = load_workbook(XLSX_PATH)
    names = wb.sheetnames
    print(f"[verify] 工作表（{len(names)}）：{names}")
    assert names == SHEET_NAMES, "工作表结构不是预期的 13 表"

    ws = wb["损益"]
    print("\n[verify] 损益表（万元）核对：")
    for r in range(2, 12):
        vals = [ws.cell(row=r, column=c).value for c in range(1, 5)]
        name = vals[0]
        nums = []
        for v in vals[1:]:
            if isinstance(v, float):
                nums.append(f"{v:>10.4f}" if abs(v) < 1 else f"{v:>10.1f}")
            else:
                nums.append(f"{str(v):>10}")
        print(f"  {str(name):<20} {' '.join(nums)}")

    exp = {3: [24.0, 88.0, 200.0], 6: [8.0, 27.6, 60.6], 7: [16.0, 60.4, 139.4],
           9: [75.0, 105.0, 135.0], 10: [-59.0, -44.6, 4.4]}
    for r, expect in exp.items():
        got = [ws.cell(row=r, column=c).value for c in range(2, 5)]
        assert all(_eq(g, e) for g, e in zip(got, expect)), f"损益第{r}行 {got} != {expect}"
    print("[verify] 损益基线（收入/直接成本/毛利/固定费用/EBITDA × 3 年）全部一致。")

    with zipfile.ZipFile(XLSX_PATH) as zf:
        bad = zf.testzip()
        assert bad is None, f"zip 损坏：{bad}"
        n = len(zf.namelist())
    size = XLSX_PATH.stat().st_size
    print(f"[verify] zipfile 完整性校验通过（{n} 个内部文件，{size:,} 字节）。")


def main(argv):
    cmd = argv[1] if len(argv) > 1 else "all"
    if cmd == "audit":
        audit()
    elif cmd == "build":
        build()
    elif cmd == "verify":
        verify()
    elif cmd == "all":
        build()
        verify()
    else:
        print(__doc__)
        sys.exit(2)


if __name__ == "__main__":
    main(sys.argv)
