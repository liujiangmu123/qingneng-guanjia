from __future__ import annotations

import io
from pathlib import Path

from PIL import Image, ImageOps
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE, MSO_SHAPE_TYPE
from pptx.enum.text import MSO_VERTICAL_ANCHOR, PP_ALIGN
from pptx.oxml.ns import qn
from pptx.oxml.xmlchemy import OxmlElement
from pptx.util import Inches, Pt


ROOT = Path(__file__).resolve().parents[1]
OUTPUT_IMAGE_DIR = ROOT / "assets" / "generated" / "slides"
OUTPUT_PPTX = ROOT / "申报材料" / "青能管家_创青春路演PPT_图像版.pptx"
GENERATED_SOURCE_DIR = Path(
    r"C:\Users\Administrator\.cursor\projects\e-Axinjihua-2027\assets"
)

SLIDE_W = Inches(13.333333)
SLIDE_H = Inches(7.5)
FONT_NAME = "Microsoft YaHei"

IVORY = "F7F2E8"
INK = "18231F"
LIME = "B7F34A"
CORAL = "FF786A"
BLUE = "4C78E8"
DEEP_GREEN = "2B6C55"
PAPER = "FFFDF8"
MUTED = "68736D"
PALE_GREEN = "E9F2E8"
PALE_BLUE = "E9EFFB"
PALE_CORAL = "FBEAE5"

FOOTER_TEXT = "青能管家 · 2026创青春 · 产品数据为原型仿真，市场财务为模型测算"

SOURCE_NAMES = [f"qingneng-slide-{i:02d}-bg.png" for i in range(1, 13)]
# Vertical crop anchors preserve the most important part of each 3:2 generated source.
CROP_Y = [0.58, 0.52, 0.66, 0.52, 0.55, 0.52, 0.48, 0.52, 0.52, 0.60, 0.55, 0.70]


def rgb(value: str) -> RGBColor:
    value = value.lstrip("#")
    return RGBColor(int(value[0:2], 16), int(value[2:4], 16), int(value[4:6], 16))


def set_east_asian_font(run, font_name: str = FONT_NAME) -> None:
    run.font.name = font_name
    r_pr = run._r.get_or_add_rPr()
    r_pr.set("lang", "zh-CN")
    for tag in ("a:latin", "a:ea", "a:cs"):
        node = r_pr.find(qn(tag))
        if node is None:
            node = OxmlElement(tag)
            r_pr.append(node)
        node.set("typeface", font_name)


def style_run(run, size: float, color: str = INK, bold: bool = False) -> None:
    set_east_asian_font(run)
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.color.rgb = rgb(color)


def add_text(
    slide,
    text: str,
    x: float,
    y: float,
    w: float,
    h: float,
    *,
    size: float,
    color: str = INK,
    bold: bool = False,
    align=PP_ALIGN.LEFT,
    valign=MSO_VERTICAL_ANCHOR.TOP,
    margin: float = 0,
    line_spacing: float = 1.05,
    space_after: float = 0,
):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame
    tf.clear()
    tf.word_wrap = True
    tf.margin_left = Inches(margin)
    tf.margin_right = Inches(margin)
    tf.margin_top = Inches(margin)
    tf.margin_bottom = Inches(margin)
    tf.vertical_anchor = valign
    for index, line in enumerate(text.split("\n")):
        paragraph = tf.paragraphs[0] if index == 0 else tf.add_paragraph()
        paragraph.alignment = align
        paragraph.line_spacing = line_spacing
        paragraph.space_after = Pt(space_after)
        run = paragraph.add_run()
        run.text = line
        style_run(run, size=size, color=color, bold=bold)
    return box


def add_rich_text(
    slide,
    spans: list[tuple[str, float, str, bool]],
    x: float,
    y: float,
    w: float,
    h: float,
    *,
    valign=MSO_VERTICAL_ANCHOR.TOP,
    align=PP_ALIGN.LEFT,
    margin: float = 0,
):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame
    tf.clear()
    tf.word_wrap = True
    tf.margin_left = Inches(margin)
    tf.margin_right = Inches(margin)
    tf.margin_top = Inches(margin)
    tf.margin_bottom = Inches(margin)
    tf.vertical_anchor = valign
    paragraph = tf.paragraphs[0]
    paragraph.alignment = align
    paragraph.line_spacing = 1.03
    for text, size, color, bold in spans:
        run = paragraph.add_run()
        run.text = text
        style_run(run, size=size, color=color, bold=bold)
    return box


def add_rect(
    slide,
    x: float,
    y: float,
    w: float,
    h: float,
    *,
    fill: str,
    radius: bool = False,
    line: str | None = None,
):
    shape_type = MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE
    shape = slide.shapes.add_shape(
        shape_type, Inches(x), Inches(y), Inches(w), Inches(h)
    )
    shape.fill.solid()
    shape.fill.fore_color.rgb = rgb(fill)
    if line:
        shape.line.color.rgb = rgb(line)
        shape.line.width = Pt(0.8)
    else:
        shape.line.fill.background()
    return shape


def add_circle(slide, x: float, y: float, diameter: float, fill: str):
    shape = slide.shapes.add_shape(
        MSO_SHAPE.OVAL, Inches(x), Inches(y), Inches(diameter), Inches(diameter)
    )
    shape.fill.solid()
    shape.fill.fore_color.rgb = rgb(fill)
    shape.line.fill.background()
    return shape


def add_chip(
    slide,
    text: str,
    x: float,
    y: float,
    w: float,
    *,
    fill: str = DEEP_GREEN,
    color: str = IVORY,
    size: float = 8.5,
):
    add_rect(slide, x, y, w, 0.31, fill=fill, radius=True)
    add_text(
        slide,
        text,
        x,
        y + 0.01,
        w,
        0.25,
        size=size,
        color=color,
        bold=True,
        align=PP_ALIGN.CENTER,
        valign=MSO_VERTICAL_ANCHOR.MIDDLE,
    )


def add_title(
    slide, text: str, *, size: float = 34, h: float = 0.84, w: float = 5.55
):
    add_text(slide, text, 0.68, 0.82, w, h, size=size, color=INK, bold=True)


def add_row_card(
    slide,
    y: float,
    label: str,
    body: str,
    *,
    x: float = 0.68,
    w: float = 5.55,
    h: float = 0.66,
    label_w: float = 1.08,
    fill: str = PAPER,
    accent: str = DEEP_GREEN,
    label_size: float = 12.5,
    body_size: float = 12.0,
    body_color: str = INK,
):
    add_rect(slide, x, y, w, h, fill=fill, radius=True)
    add_rect(slide, x, y, 0.075, h, fill=accent, radius=False)
    add_text(
        slide,
        label,
        x + 0.20,
        y + 0.03,
        label_w,
        h - 0.06,
        size=label_size,
        color=accent,
        bold=True,
        valign=MSO_VERTICAL_ANCHOR.MIDDLE,
    )
    add_text(
        slide,
        body,
        x + 0.20 + label_w,
        y + 0.03,
        w - label_w - 0.36,
        h - 0.06,
        size=body_size,
        color=body_color,
        valign=MSO_VERTICAL_ANCHOR.MIDDLE,
        line_spacing=1.0,
    )


def add_note(slide, text: str):
    # The solid ivory strip keeps source-art grain and dark particles away from citations.
    add_rect(slide, 0.54, 6.48, 5.92, 0.48, fill=IVORY, radius=True)
    add_circle(slide, 0.68, 6.61, 0.09, LIME)
    add_text(
        slide,
        text,
        0.86,
        6.54,
        5.42,
        0.34,
        size=7.8,
        color=MUTED,
        valign=MSO_VERTICAL_ANCHOR.MIDDLE,
        line_spacing=1.0,
    )


def add_footer(slide, page: int):
    add_rect(slide, 0, 7.16, 13.333333, 0.34, fill=IVORY)
    add_rect(slide, 0, 7.15, 13.333333, 0.015, fill=DEEP_GREEN)
    add_text(
        slide,
        FOOTER_TEXT,
        0.68,
        7.22,
        10.7,
        0.16,
        size=7.5,
        color=INK,
        valign=MSO_VERTICAL_ANCHOR.MIDDLE,
    )
    add_text(
        slide,
        f"{page:02d} / 12",
        11.78,
        7.22,
        0.86,
        0.16,
        size=7.5,
        color=DEEP_GREEN,
        bold=True,
        align=PP_ALIGN.RIGHT,
        valign=MSO_VERTICAL_ANCHOR.MIDDLE,
    )


def add_base_slide(prs: Presentation, jpeg_bytes: bytes, page: int, section: str):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    slide.shapes.add_picture(
        io.BytesIO(jpeg_bytes), 0, 0, width=SLIDE_W, height=SLIDE_H
    )
    add_chip(slide, f"{page:02d}  {section}", 0.68, 0.36, 1.42)
    return slide


def build_slide_01(prs, image):
    slide = add_base_slide(prs, image, 1, "项目定位")
    add_text(slide, "青能管家", 0.68, 1.13, 5.2, 0.62, size=40, bold=True)
    add_text(
        slide,
        "让用能看得懂，让低碳有反馈",
        0.70,
        1.94,
        5.1,
        0.42,
        size=21,
        color=DEEP_GREEN,
        bold=True,
    )
    add_rect(slide, 0.70, 2.52, 0.92, 0.07, fill=LIME)
    add_text(
        slide,
        "基于校园用能数据的高校宿舍\n低碳生活服务平台",
        0.70,
        2.82,
        4.95,
        0.84,
        size=15,
        color=INK,
        bold=True,
        line_spacing=1.08,
    )
    add_text(
        slide,
        "学校购买服务｜学生免费使用｜复用已有分户计量",
        0.70,
        3.84,
        5.3,
        0.30,
        size=12.5,
        color=MUTED,
    )
    add_chip(slide, "B2B2C · 学生服务层", 0.70, 4.28, 1.72, fill=LIME, color=INK)
    add_rect(slide, 0.68, 4.87, 5.15, 0.81, fill=PAPER, radius=True)
    add_text(
        slide,
        "2026年“创青春”甘肃省青年创新创业大赛",
        0.91,
        5.00,
        4.75,
        0.23,
        size=11.5,
        color=INK,
        bold=True,
    )
    add_text(
        slide,
        "消费新业态新模式新场景专项赛 · 创新组",
        0.91,
        5.34,
        4.75,
        0.19,
        size=9.5,
        color=DEEP_GREEN,
    )
    add_chip(
        slide,
        "概念验证＋软件 MVP｜未接入真实学校系统",
        0.70,
        5.98,
        3.30,
        fill=CORAL,
        color=INK,
        size=8.2,
    )
    add_note(
        slide,
        "本页不使用效果数据；项目处于概念验证＋软件MVP阶段。版本日期：2026-08-13。",
    )
    add_footer(slide, 1)


def build_slide_02(prs, image):
    slide = add_base_slide(prs, image, 2, "问题")
    add_title(slide, "电表记录了每一度电，\n学生却看不懂、用不上", size=31, h=0.93)
    add_row_card(
        slide,
        2.02,
        "看不见",
        "学生常只见余额，不见用量与变化",
        h=0.72,
        fill=PAPER,
        accent=BLUE,
    )
    add_row_card(
        slide,
        2.89,
        "看不懂",
        "后台是专业参数，缺少生活化解释",
        h=0.72,
        fill=PAPER,
        accent=CORAL,
    )
    add_row_card(
        slide,
        3.76,
        "没反馈",
        "宣传、行动、结果之间没有闭环",
        h=0.72,
        fill=PAPER,
        accent=LIME,
    )
    add_rect(slide, 0.68, 4.82, 5.55, 1.12, fill=INK, radius=True)
    add_text(
        slide,
        "问题不是没有数据，",
        0.94,
        5.02,
        4.96,
        0.28,
        size=15.5,
        color=IVORY,
        bold=True,
    )
    add_text(
        slide,
        "而是数据没有变成学生看得懂、愿参与的服务。",
        0.94,
        5.43,
        4.96,
        0.25,
        size=12.2,
        color=LIME,
    )
    add_note(
        slide,
        "“看不见／看不懂／没反馈”为原型阶段需求判断，待真实访谈与试点验证。",
    )
    add_footer(slide, 2)


def build_slide_03(prs, image):
    slide = add_base_slide(prs, image, 3, "机会")
    add_title(
        slide,
        "2,952所高校、3,953.96万\n在校生，政策要求“精准分析”",
        size=28,
        h=0.92,
        w=6.25,
    )
    add_rect(slide, 0.68, 2.02, 2.36, 1.18, fill=PAPER, radius=True)
    add_text(slide, "2,952", 0.90, 2.22, 1.95, 0.45, size=29, color=DEEP_GREEN, bold=True)
    add_text(slide, "所普通高校", 0.92, 2.76, 1.70, 0.22, size=10.5, color=MUTED)
    add_rect(slide, 3.18, 2.02, 2.93, 1.18, fill=PAPER, radius=True)
    add_text(slide, "3,953.96万", 3.39, 2.22, 2.48, 0.45, size=25, color=BLUE, bold=True)
    add_text(
        slide,
        "普通、职业本专科在校生",
        3.41,
        2.76,
        2.28,
        0.22,
        size=9.7,
        color=MUTED,
    )
    add_chip(slide, "甘肃 · 49所普通高校", 0.69, 3.43, 1.82, fill=CORAL, color=INK)
    add_rect(slide, 0.68, 3.98, 5.43, 1.14, fill=PALE_GREEN, radius=True)
    add_text(
        slide,
        "政策要求",
        0.92,
        4.15,
        0.88,
        0.22,
        size=10.5,
        color=DEEP_GREEN,
        bold=True,
    )
    add_text(
        slide,
        "“建立校园能耗监测体系，对能耗数据\n实时跟踪和精准分析”",
        1.84,
        4.12,
        3.98,
        0.60,
        size=12.2,
        color=INK,
        bold=True,
        line_spacing=1.02,
    )
    add_rich_text(
        slide,
        [
            ("已有计量", 12.0, INK, True),
            ("  →  ", 12.0, LIME, True),
            ("数据适配", 12.0, INK, True),
            ("  →  ", 12.0, LIME, True),
            ("学生服务", 12.0, DEEP_GREEN, True),
        ],
        0.72,
        5.47,
        4.55,
        0.30,
    )
    add_text(
        slide,
        "策略：复用，不重建",
        0.72,
        5.89,
        2.4,
        0.23,
        size=10.5,
        color=CORAL,
        bold=True,
    )
    add_note(
        slide,
        "公开统计｜教育部高校名单（截至2026-06-17）与《2025年全国教育事业发展统计公报》；访问2026-08-13。",
    )
    add_footer(slide, 3)


def build_slide_04(prs, image):
    slide = add_base_slide(prs, image, 4, "产品")
    add_title(slide, "数据适配 → 时序分析 →\n学生反馈 → 学校闭环", size=29, h=0.90)
    add_row_card(
        slide,
        1.92,
        "01 数据适配",
        "按校支持API、数据库只读视图、文件交换或既有能源平台接口",
        h=0.74,
        label_w=1.32,
        accent=DEEP_GREEN,
        body_size=12.0,
    )
    add_row_card(
        slide,
        2.78,
        "02 时序分析",
        "动态基线、异常识别、数据质量检查",
        h=0.68,
        label_w=1.32,
        accent=BLUE,
    )
    add_row_card(
        slide,
        3.58,
        "03 学生反馈",
        "今日用能、可解释提醒、节能建议、任务与低碳积分",
        h=0.74,
        label_w=1.32,
        accent=CORAL,
    )
    add_row_card(
        slide,
        4.44,
        "04 学校闭环",
        "聚合统计、人工复核、活动组织与效果评价",
        h=0.68,
        label_w=1.32,
        accent=LIME,
    )
    add_rect(slide, 0.68, 5.30, 5.55, 0.72, fill=INK, radius=True)
    add_text(
        slide,
        "B2B2C",
        0.93,
        5.48,
        0.90,
        0.23,
        size=12.5,
        color=LIME,
        bold=True,
    )
    add_text(
        slide,
        "学校付费，学生免费",
        1.85,
        5.47,
        3.45,
        0.25,
        size=13.0,
        color=IVORY,
        bold=True,
    )
    add_note(
        slide,
        "产品架构设计｜当前未接入任何真实学校系统，接口方式需授权与数据勘查后确定。",
    )
    add_footer(slide, 4)


def build_slide_05(prs, image):
    slide = add_base_slide(prs, image, 5, "学生体验")
    add_title(
        slide,
        "今天用了多少？是否偏高？\n为什么提醒？改善得到什么？",
        size=28.5,
        h=0.92,
    )
    add_row_card(
        slide,
        1.92,
        "今日用能",
        "3.7 kWh（原型仿真）",
        h=0.55,
        accent=BLUE,
        body_size=12.2,
    )
    add_row_card(
        slide,
        2.58,
        "相对基线",
        "低 8.4%（原型仿真）",
        h=0.55,
        accent=LIME,
        body_size=12.2,
    )
    add_row_card(
        slide,
        3.24,
        "可解释提醒",
        "只说曲线偏离与检查建议，不猜测具体电器或人员状态",
        h=0.66,
        label_w=1.20,
        accent=CORAL,
        body_size=12.0,
    )
    add_row_card(
        slide,
        4.01,
        "改善反馈",
        "按0.4471 kg CO₂/kWh折算减碳量，累积低碳积分与档案",
        h=0.66,
        label_w=1.20,
        accent=DEEP_GREEN,
        body_size=11.8,
    )
    add_row_card(
        slide,
        4.78,
        "积分权重",
        "60%自身改善＋20%同类参考＋20%任务参与",
        h=0.56,
        label_w=1.20,
        accent=BLUE,
        body_size=11.8,
    )
    add_rect(slide, 0.68, 5.51, 5.55, 0.74, fill=PALE_GREEN, radius=True)
    add_text(
        slide,
        "五个演示场景",
        0.91,
        5.64,
        1.20,
        0.20,
        size=9.8,
        color=DEEP_GREEN,
        bold=True,
    )
    add_text(
        slide,
        "正常宿舍｜晚间持续高负荷｜深夜异常持续负荷\n节能改善｜低碳挑战周",
        2.06,
        5.59,
        3.90,
        0.42,
        size=9.8,
        color=INK,
        bold=True,
        line_spacing=1.0,
    )
    add_note(
        slide,
        "原型仿真｜3.7 kWh、-8.4%、积分与等级均为仿真；0.4471 kg CO₂/kWh为模型折算口径。",
    )
    add_footer(slide, 5)


def build_slide_06(prs, image):
    slide = add_base_slide(prs, image, 6, "学校价值")
    add_title(slide, "学生服务、低碳教育、\n管理辅助、活动评价", size=31, h=0.92)
    add_row_card(
        slide,
        1.94,
        "学生服务",
        "面向全体住宿学生的免费用能反馈",
        h=0.68,
        accent=CORAL,
    )
    add_row_card(
        slide,
        2.74,
        "低碳教育",
        "把绿色校园从海报宣传变成日常行为养成",
        h=0.68,
        accent=LIME,
    )
    add_row_card(
        slide,
        3.54,
        "管理辅助",
        "持续高负荷、异常时段与数据质量线索，供人工复核",
        h=0.74,
        accent=BLUE,
    )
    add_row_card(
        slide,
        4.40,
        "活动评价",
        "活动前后有数据对比，不只看参与人数",
        h=0.68,
        accent=DEEP_GREEN,
    )
    add_rect(slide, 0.68, 5.30, 5.55, 0.84, fill=PALE_CORAL, radius=True)
    add_text(
        slide,
        "安全边界",
        0.92,
        5.48,
        0.90,
        0.22,
        size=11,
        color=CORAL,
        bold=True,
    )
    add_text(
        slide,
        "仅作辅助识别并交人工复核，不替代安全设施与制度，\n不承诺防止火灾。",
        1.82,
        5.43,
        4.03,
        0.44,
        size=10.6,
        color=INK,
        bold=True,
        line_spacing=1.0,
    )
    add_note(
        slide,
        "原型仿真｜管理端数据为仿真；安全定位仅为辅助提醒与人工复核线索。",
    )
    add_footer(slide, 6)


def build_slide_07(prs, image):
    slide = add_base_slide(prs, image, 7, "行为闭环")
    add_title(slide, "一次提醒不是产品，\n持续反馈才是服务", size=32, h=0.92)
    add_rect(slide, 0.68, 1.98, 5.25, 0.63, fill=INK, radius=True)
    add_rich_text(
        slide,
        [
            ("数据", 12.5, IVORY, True),
            (" → ", 12.5, LIME, True),
            ("反馈", 12.5, IVORY, True),
            (" → ", 12.5, LIME, True),
            ("行为", 12.5, IVORY, True),
            (" → ", 12.5, LIME, True),
            ("激励", 12.5, IVORY, True),
            (" → ", 12.5, LIME, True),
            ("改善", 12.5, IVORY, True),
            (" → 数据", 12.5, LIME, True),
        ],
        0.91,
        2.15,
        4.80,
        0.26,
        valign=MSO_VERTICAL_ANCHOR.MIDDLE,
    )
    add_rect(slide, 0.68, 2.91, 5.25, 1.34, fill=PALE_GREEN, radius=True)
    add_chip(slide, "北极星指标", 0.92, 3.12, 1.08, fill=DEEP_GREEN)
    add_text(
        slide,
        "每周“看懂并行动”的宿舍占比",
        0.92,
        3.56,
        4.72,
        0.28,
        size=16.5,
        color=INK,
        bold=True,
    )
    add_text(
        slide,
        "当周查看用能反馈，且完成至少1个低碳行动的宿舍比例",
        0.92,
        3.92,
        4.72,
        0.22,
        size=9.8,
        color=MUTED,
    )
    add_rect(slide, 0.68, 4.54, 5.25, 1.12, fill=PAPER, radius=True)
    add_text(
        slide,
        "数据质量先于行为判断",
        0.92,
        4.76,
        2.28,
        0.26,
        size=13.5,
        color=CORAL,
        bold=True,
    )
    add_text(
        slide,
        "缺失、跳变时暂停建议与积分，不让坏数据冤枉学生。",
        0.92,
        5.16,
        4.70,
        0.24,
        size=11.5,
        color=INK,
    )
    add_note(
        slide,
        "产品设计定义｜目标值待真实试点标定；动态基线与阈值需真实历史数据校准。",
    )
    add_footer(slide, 7)


def build_slide_08(prs, image):
    slide = add_base_slide(prs, image, 8, "差异化")
    add_title(slide, "别人解决“测、看、控”，\n我们解决“学生怎么参与”", size=30, h=0.92)
    add_row_card(
        slide,
        1.94,
        "智能电表",
        "怎么测：计量、抄表、预付费",
        h=0.64,
        accent=MUTED,
        fill=PAPER,
    )
    add_row_card(
        slide,
        2.69,
        "能源平台",
        "学校怎么看：监测、统计、报表",
        h=0.64,
        accent=BLUE,
        fill=PALE_BLUE,
    )
    add_row_card(
        slide,
        3.44,
        "安全系统",
        "怎么控制：限电、断电、防护",
        h=0.64,
        accent=DEEP_GREEN,
        fill=PALE_GREEN,
    )
    add_row_card(
        slide,
        4.19,
        "青能管家",
        "学生怎么参与：看得懂、愿行动、有反馈",
        h=0.78,
        accent=INK,
        fill=LIME,
        body_size=12.2,
    )
    add_text(
        slide,
        "既有系统之上的学生服务层",
        0.70,
        5.25,
        3.20,
        0.25,
        size=12.5,
        color=DEEP_GREEN,
        bold=True,
    )
    add_chip(slide, "存量数据服务化", 0.69, 5.67, 1.22, fill=DEEP_GREEN)
    add_chip(slide, "双端反馈", 2.02, 5.67, 0.88, fill=BLUE)
    add_chip(slide, "公平激励", 3.00, 5.67, 0.88, fill=CORAL, color=INK)
    add_chip(slide, "轻量适配", 3.98, 5.67, 0.88, fill=LIME, color=INK)
    add_note(
        slide,
        "公开功能定位比较｜依据安科瑞、威胜公开方案与政府采购项目整理，访问2026-08-13。",
    )
    add_footer(slide, 8)


def build_slide_09(prs, image):
    slide = add_base_slide(prs, image, 9, "商业模式")
    add_title(
        slide,
        "学校付费、学生免费\n第3年19校、收入200万元\nEBITDA转正（+4.4万元）",
        size=28,
        h=1.28,
    )
    add_chip(slide, "模型测算", 4.86, 0.36, 0.90, fill=CORAL, color=INK)
    add_row_card(
        slide,
        2.20,
        "单楼试点",
        "1.5—3万元 / 3个月",
        h=0.50,
        label_w=1.25,
        accent=CORAL,
        body_size=12.4,
    )
    add_row_card(
        slide,
        2.80,
        "SaaS年费",
        "典型8万元 / 校 / 年",
        h=0.50,
        label_w=1.25,
        accent=LIME,
        body_size=12.4,
    )
    add_row_card(
        slide,
        3.40,
        "接口与部署",
        "一次性2—8万元",
        h=0.50,
        label_w=1.25,
        accent=BLUE,
        body_size=12.4,
    )
    add_rect(slide, 0.68, 4.06, 5.55, 1.16, fill=INK, radius=True)
    add_text(
        slide,
        "第3年基准情景",
        0.94,
        4.18,
        1.55,
        0.23,
        size=10.5,
        color=LIME,
        bold=True,
    )
    add_rich_text(
        slide,
        [
            ("19校", 24, IVORY, True),
            ("  活跃     ", 9.5, MUTED, False),
            ("200万元", 21, IVORY, True),
            ("  收入     ", 9.5, MUTED, False),
            ("+4.4万元", 21, LIME, True),
            ("  EBITDA", 9.5, MUTED, False),
        ],
        0.94,
        4.50,
        5.00,
        0.50,
        valign=MSO_VERTICAL_ANCHOR.MIDDLE,
    )
    add_text(
        slide,
        "三年路径｜活跃学校 2→8→19所｜收入 24→88→200万元｜EBITDA -59→-44.6→+4.4万元",
        0.70,
        5.42,
        5.45,
        0.42,
        size=9.2,
        color=INK,
        bold=True,
    )
    add_text(
        slide,
        "理论市场：全国2,952所×8万≈2.36亿元/年；甘肃49所上限392万元/年",
        0.70,
        5.91,
        5.45,
        0.22,
        size=8.5,
        color=DEEP_GREEN,
    )
    add_note(
        slide,
        "模型测算｜SaaS 8万/校/年；新校部署收入4万；续费率85%；全部并非已实现业绩。",
    )
    add_footer(slide, 9)


def build_slide_10(prs, image):
    slide = add_base_slide(prs, image, 10, "试点路线")
    add_title(slide, "现在可演示，五步到可复制", size=30.5, h=0.58, w=6.35)
    add_row_card(
        slide,
        1.67,
        "现在",
        "概念验证＋软件MVP；正常宿舍／晚间持续高负荷／深夜异常持续负荷／节能改善／低碳挑战周",
        h=1.02,
        label_w=0.78,
        accent=LIME,
        body_size=11.7,
    )
    add_row_card(
        slide,
        2.82,
        "0—3月",
        "真实师生访谈、脱敏数据样例、影子运行",
        h=0.63,
        label_w=0.88,
        accent=BLUE,
    )
    add_row_card(
        slide,
        3.57,
        "3—6月",
        "单楼试点：4—8周基线＋4—8周干预；试点包1.5—3万元 / 3个月",
        h=0.78,
        label_w=0.88,
        accent=CORAL,
        body_size=11.7,
    )
    add_row_card(
        slide,
        4.47,
        "6—12月",
        "校内扩容：多楼栋接入与活动运营",
        h=0.63,
        label_w=0.88,
        accent=DEEP_GREEN,
    )
    add_row_card(
        slide,
        5.22,
        "12月后",
        "区域复制：面向甘肃及周边高校标准化交付",
        h=0.63,
        label_w=0.88,
        accent=BLUE,
    )
    add_text(
        slide,
        "效果评价将校正天气、考试周、入住率与设备变化",
        0.70,
        6.05,
        5.20,
        0.23,
        size=9.2,
        color=DEEP_GREEN,
        bold=True,
    )
    add_note(
        slide,
        "计划目标｜未获学校授权前不启动；当前无试点、无客户、无收入。",
    )
    add_footer(slide, 10)


def build_slide_11(prs, image):
    slide = add_base_slide(prs, image, 11, "信任边界")
    add_title(slide, "数据可用，边界先行", size=36, h=0.60)
    cards = [
        ("最小必要", "只处理宿舍、时间、电量", DEEP_GREEN, PALE_GREEN),
        ("分级授权", "学生看本宿舍，管理按职责", BLUE, PALE_BLUE),
        ("目的限制", "不推断在寝、身份、健康", CORAL, PALE_CORAL),
        ("默认匿名", "排行榜用昵称或宿舍代号", DEEP_GREEN, PALE_GREEN),
        ("可审计", "查看、导出、复核全留痕", BLUE, PALE_BLUE),
        ("有期限", "保存期限与删除机制写清", CORAL, PALE_CORAL),
    ]
    for index, (label, body, accent, fill) in enumerate(cards):
        col = index % 2
        row = index // 2
        x = 0.68 + col * 2.75
        y = 1.68 + row * 1.04
        add_rect(slide, x, y, 2.55, 0.84, fill=fill, radius=True)
        add_circle(slide, x + 0.19, y + 0.19, 0.12, accent)
        add_text(
            slide,
            label,
            x + 0.42,
            y + 0.13,
            1.82,
            0.22,
            size=12.2,
            color=accent,
            bold=True,
        )
        add_text(
            slide,
            body,
            x + 0.19,
            y + 0.48,
            2.14,
            0.19,
            size=10.2,
            color=INK,
        )
    add_rect(slide, 0.68, 4.98, 5.30, 1.10, fill=INK, radius=True)
    add_text(
        slide,
        "人工复核",
        0.92,
        5.17,
        0.82,
        0.22,
        size=11,
        color=LIME,
        bold=True,
    )
    add_text(
        slide,
        "线索 → 通知 → 复核 → 确认 / 误报 → 关闭",
        1.76,
        5.15,
        3.82,
        0.25,
        size=12.1,
        color=IVORY,
        bold=True,
    )
    add_text(
        slide,
        "所有异常线索由人工定性，系统不下最终结论。",
        0.92,
        5.57,
        4.70,
        0.22,
        size=10.2,
        color=IVORY,
    )
    add_note(
        slide,
        "产品设计承诺｜试点前需与学校书面确认保存期限、删除机制与数据责任。",
    )
    add_footer(slide, 11)


def build_slide_12(prs, image):
    slide = add_base_slide(prs, image, 12, "下一步")
    add_title(slide, "三件事，把“可演示”\n变成“可验证”", size=33, h=0.92)
    add_row_card(
        slide,
        1.98,
        "要数据样例",
        "一份脱敏历史用能数据，或只读影子运行授权",
        h=0.76,
        label_w=1.28,
        accent=BLUE,
    )
    add_row_card(
        slide,
        2.88,
        "要单楼试点",
        "一栋已有分户计量的宿舍楼，3个月验证",
        h=0.76,
        label_w=1.28,
        accent=LIME,
    )
    add_row_card(
        slide,
        3.78,
        "要跨部门协同",
        "后勤、学工、团委、信息化联合工作小组",
        h=0.76,
        label_w=1.42,
        accent=CORAL,
    )
    add_rect(slide, 0.68, 4.78, 5.55, 0.80, fill=PAPER, radius=True)
    add_text(
        slide,
        "团队",
        0.92,
        4.97,
        0.52,
        0.22,
        size=11,
        color=DEEP_GREEN,
        bold=True,
    )
    add_text(
        slide,
        "项目负责人｜产品运营｜技术开发｜数据分析｜市场调研",
        1.46,
        4.96,
        4.42,
        0.23,
        size=9.8,
        color=INK,
        bold=True,
    )
    add_text(
        slide,
        "姓名【待填写】",
        1.46,
        5.28,
        2.20,
        0.19,
        size=8.8,
        color=CORAL,
    )
    add_text(
        slide,
        "让用能看得懂，让低碳有反馈",
        0.70,
        5.86,
        5.25,
        0.36,
        size=19,
        color=DEEP_GREEN,
        bold=True,
    )
    add_note(
        slide,
        "合作请求｜不代表已获授权或达成合作；团队姓名、专业、经历与联系方式【待填写】。",
    )
    add_footer(slide, 12)


BUILDERS = [
    build_slide_01,
    build_slide_02,
    build_slide_03,
    build_slide_04,
    build_slide_05,
    build_slide_06,
    build_slide_07,
    build_slide_08,
    build_slide_09,
    build_slide_10,
    build_slide_11,
    build_slide_12,
]


def prepare_image(source: Path, destination: Path, crop_y: float):
    with Image.open(source) as opened:
        image = ImageOps.exif_transpose(opened).convert("RGB")
        fitted = ImageOps.fit(
            image,
            (1920, 1080),
            method=Image.Resampling.LANCZOS,
            centering=(0.5, crop_y),
        )
    destination.parent.mkdir(parents=True, exist_ok=True)
    fitted.save(destination, "PNG", optimize=True, compress_level=9)

    selected = None
    selected_quality = 85
    for quality in (85, 82, 79, 76, 73, 70):
        stream = io.BytesIO()
        fitted.save(
            stream,
            "JPEG",
            quality=quality,
            optimize=True,
            progressive=True,
            subsampling=2,
        )
        selected = stream.getvalue()
        selected_quality = quality
        if len(selected) <= 800 * 1024:
            break
    assert selected is not None
    if len(selected) > 800 * 1024:
        raise RuntimeError(
            f"Embedded image still exceeds 800 KB: {destination.name} "
            f"({len(selected) / 1024:.1f} KB)"
        )
    return selected, selected_quality, len(selected), fitted.size


def build_deck():
    OUTPUT_IMAGE_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_PPTX.parent.mkdir(parents=True, exist_ok=True)

    jpeg_images: list[bytes] = []
    image_report: list[tuple[str, int, int, tuple[int, int]]] = []
    for index, source_name in enumerate(SOURCE_NAMES, start=1):
        target = OUTPUT_IMAGE_DIR / f"slide-{index:02d}.png"
        source = GENERATED_SOURCE_DIR / source_name
        if not source.exists():
            # Allows rebuilding after the temporary generated sources are removed.
            source = target
        if not source.exists():
            raise FileNotFoundError(f"Missing generated source image: {source_name}")
        jpeg, quality, byte_count, dimensions = prepare_image(
            source, target, CROP_Y[index - 1]
        )
        jpeg_images.append(jpeg)
        image_report.append((target.name, quality, byte_count, dimensions))

    prs = Presentation()
    prs.slide_width = SLIDE_W
    prs.slide_height = SLIDE_H
    for builder, image in zip(BUILDERS, jpeg_images, strict=True):
        builder(prs, image)
    prs.save(OUTPUT_PPTX)

    print("Embedded image report:")
    for name, quality, byte_count, dimensions in image_report:
        print(
            f"  {name}: {dimensions[0]}x{dimensions[1]}, "
            f"JPEG q{quality}, {byte_count / 1024:.1f} KB"
        )
    print(f"Saved: {OUTPUT_PPTX}")


def validate_deck():
    prs = Presentation(OUTPUT_PPTX)
    assert len(prs.slides) == 12, f"Expected 12 slides, found {len(prs.slides)}"
    assert prs.slide_width == SLIDE_W and prs.slide_height == SLIDE_H

    slide_texts: list[str] = []
    for index, slide in enumerate(prs.slides, start=1):
        picture_count = sum(
            1 for shape in slide.shapes if shape.shape_type == MSO_SHAPE_TYPE.PICTURE
        )
        text_shapes = [
            shape
            for shape in slide.shapes
            if getattr(shape, "has_text_frame", False) and shape.text_frame.text.strip()
        ]
        all_text = "\n".join(shape.text_frame.text for shape in text_shapes)
        slide_texts.append(all_text)
        assert picture_count >= 1, f"Slide {index} has no image"
        assert len(text_shapes) >= 2, f"Slide {index} has insufficient text layers"
        assert FOOTER_TEXT in all_text, f"Slide {index} is missing the required footer"
        assert "已试点" not in all_text
        assert "已签约" not in all_text
        assert "已接入真实系统" not in all_text

    assert "2,952" in slide_texts[2] and "3,953.96万" in slide_texts[2]
    for required in ("19校", "200万元", "+4.4万元", "典型8万元 / 校 / 年"):
        assert required in slide_texts[8], f"Slide 9 is missing: {required}"
    assert "1.5—3万元 / 3个月" in slide_texts[9]
    scenario_text = slide_texts[4] + "\n" + slide_texts[9]
    for scenario in (
        "正常宿舍",
        "晚间持续高负荷",
        "深夜异常持续负荷",
        "节能改善",
        "低碳挑战周",
    ):
        assert scenario in scenario_text, f"Missing demo scenario: {scenario}"

    for index in range(1, 13):
        image_path = OUTPUT_IMAGE_DIR / f"slide-{index:02d}.png"
        with Image.open(image_path) as image:
            assert image.size == (1920, 1080), f"Wrong size: {image_path}"

    pptx_bytes = OUTPUT_PPTX.stat().st_size
    assert pptx_bytes < 15 * 1024 * 1024, (
        f"PPTX exceeds 15 MB: {pptx_bytes / 1024 / 1024:.2f} MB"
    )
    print(
        f"Validation passed: 12 slides; each has image + text; "
        f"16:9; PNG sources 1920x1080; PPTX {pptx_bytes / 1024 / 1024:.2f} MB."
    )


if __name__ == "__main__":
    build_deck()
    validate_deck()
