#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Update the 12-page pitch deck with locked demo numbers and product screenshots."""

from copy import deepcopy
from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN
from pptx.oxml.ns import qn
from pptx.util import Emu, Inches, Pt

ROOT = Path(__file__).resolve().parents[1]
PPT = ROOT / "申报材料" / "青能管家_创青春路演PPT.pptx"
SHOTS = ROOT / "申报材料" / "ppt-shots"
OUT = ROOT / "申报材料" / "青能管家_创青春路演PPT.pptx"

INK = RGBColor(0x17, 0x23, 0x1F)
MUTED = RGBColor(0x5B, 0x66, 0x60)
GREEN = RGBColor(0x3F, 0x6B, 0x14)
DEEP = RGBColor(0x0B, 0x6B, 0x57)


def set_run_text(shape, text: str) -> None:
    tf = shape.text_frame
    first = True
    for para in tf.paragraphs:
        if first and para.runs:
            para.runs[0].text = text
            for run in para.runs[1:]:
                run.text = ""
            first = False
        elif first:
            para.text = text
            first = False
        else:
            for run in para.runs:
                run.text = ""


def find_by_text(slide, needle: str):
    for shape in slide.shapes:
        if shape.has_text_frame and needle in shape.text_frame.text:
            return shape
    raise KeyError(needle)


def add_picture_fit(slide, path, left, top, width, height):
    pic = slide.shapes.add_picture(str(path), left, top, width=width)
    # keep ratio; if too tall, scale by height
    if pic.height > height:
        ratio = height / pic.height
        pic.width = int(pic.width * ratio)
        pic.height = height
    return pic


def add_label(slide, text, left, top, width, height, size=11, color=MUTED, bold=False, align=PP_ALIGN.LEFT):
    box = slide.shapes.add_textbox(left, top, width, height)
    tf = box.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.alignment = align
    run = p.add_run()
    run.text = text
    run.font.size = Pt(size)
    run.font.color.rgb = color
    run.font.bold = bold
    run.font.name = "Microsoft YaHei"
    rpr = run._r.get_or_add_rPr()
    ea = rpr.find(qn("a:ea"))
    if ea is None:
        ea = rpr.makeelement(qn("a:ea"), {})
        rpr.append(ea)
    ea.set("typeface", "Microsoft YaHei")
    return box


def main() -> None:
    prs = Presentation(str(PPT))

    # P2 — no balance narrative
    s2 = prs.slides[1]
    set_run_text(find_by_text(s2, "数据早已产生"), "数据在后台，学生日常却得不到反馈")
    set_run_text(
        find_by_text(s2, "高校宿舍的分户计量数据"),
        "学校已经有分户计量。学生通常接触不到有意义的反馈：不知道今天用了多少、和自己比怎样、改了有没有效果。",
    )
    set_run_text(find_by_text(s2, "学生侧"), "学生日常")
    set_run_text(find_by_text(s2, "看不见"), "缺反馈")
    set_run_text(
        find_by_text(s2, "缺少趋势"),
        "看不见今日用量、自身对比和改变后的结果。",
    )

    # P5 — real student screenshot + new numbers
    s5 = prs.slides[4]
    set_run_text(find_by_text(s5, "学生端只回答"), "打开就能看见今天用了多少、和自己比怎样")
    set_run_text(find_by_text(s5, "3.6 kWh"), "1.00 kWh")
    set_run_text(find_by_text(s5, "主数字"), "7N-S14 · 3月18日")
    set_run_text(find_by_text(s5, "较基线"), "较基线 +5.9%")
    set_run_text(find_by_text(s5, "与自身历史比较"), "和自己比，不是排名")
    set_run_text(find_by_text(s5, "持续高于同时段"), "峰值 22:15")
    set_run_text(find_by_text(s5, "给出依据"), "303 W · 当日主峰")
    set_run_text(find_by_text(s5, "+80 积分"), "23:00 归零")
    set_run_text(find_by_text(s5, "记录改变"), "晚自习低谷可见")
    set_run_text(
        find_by_text(s5, "页面展示均为"),
        "原型仿真 · 7N-S14 当日 1.00 kWh / 自身基线 0.95 kWh。数字来自同一套 21 天样本，不是另写的演示值。",
    )

    # hide original four cards by covering lower area with screenshot
    # shrink cards? Better: overlay curve image across bottom half of the four cards
    add_picture_fit(
        s5,
        SHOTS / "student-curve.png",
        Inches(0.55),
        Inches(3.92),
        Inches(11.9),
        Inches(2.45),
    )

    # P6 — school screenshot + sample numbers
    s6 = prs.slides[5]
    set_run_text(find_by_text(s6, "学校购买的不是"), "学校买到的是学生服务，不是一张后勤大屏")
    set_run_text(find_by_text(s6, "把抽象倡议"), "学生每天能看见自己的用电反馈")
    set_run_text(find_by_text(s6, "数据—行为"), "晚自习忘关灯这种事，能提醒、能记录")
    set_run_text(find_by_text(s6, "筛选持续偏高"), "高负荷与断电线索交给人工复核")
    set_run_text(find_by_text(s6, "固定基线"), "18 间参与，有降有平有升，能看见分化")
    set_run_text(
        find_by_text(s6, "经济价值"),
        "演示日楼栋 47.4 kWh · 寝均 1.32 kWh · 完整率 99.96% · 待复核 4 项   原型仿真",
    )
    add_picture_fit(
        s6,
        SHOTS / "school-metrics.png",
        Inches(0.55),
        Inches(6.12),
        Inches(12.0),
        Inches(0.88),
    )

    # P7 — replace north-star with real task results + keep loop
    s7 = prs.slides[6]
    set_run_text(find_by_text(s7, "核心不是看板"), "同一套样本里，任务效果并不整齐")
    set_run_text(
        find_by_text(s7, "每周完成"),
        "18 间参与宿舍：13 间下降、3 间基本持平、2 间略升；平均改善 8.2%。对照同期 -4.43%。",
    )
    set_run_text(
        find_by_text(s7, "建议北极星"),
        "第1周基线 → 第2周任务 → 第3周跟踪。证明产品能记录变化，不证明已经节电很多。",
    )

    # P9 — de-emphasize EBITDA
    s9 = prs.slides[8]
    set_run_text(find_by_text(s9, "4.8—25"), "先试点，再按年")
    set_run_text(
        find_by_text(s9, "SaaS：基础费"),
        "单楼试点 1.5—3 万 / 3个月\n正式服务按年，典型假设 8 万/校/年\n（商业模型假设，不是成交价）",
    )
    set_run_text(find_by_text(s9, "第3年 19"), "三年小规模复制")
    set_run_text(
        find_by_text(s9, "收入 200"),
        "2 校 → 8 校 → 19 校\n收入 24 万 → 88 万 → 200 万\n完整测算见计划书，不是已实现业绩",
    )

    # P10 — software MVP wording
    s10 = prs.slides[9]
    set_run_text(find_by_text(s10, "概念验证"), "软件 MVP")
    set_run_text(find_by_text(s10, "仿真 MVP"), "双端可演示\n五场景可切换")

    prs.save(str(OUT))
    print("saved", OUT)


if __name__ == "__main__":
    main()
