"""青能管家交付导出管线。

从 Markdown 源稿、项目事实与 AI 封面底图生成最终提交物：
1. 申报材料/青能管家_商业计划书.docx / .pdf（满页图片封面 + 章节分隔横幅）
2. 申报材料/青能管家_创青春路演PPT.pptx（16:9，12页）
3. 申报材料/青能管家_项目主题图.png（设计源）/ .jpg / .pdf（上传格式）
4. 申报材料/青能管家_交付文件说明.txt
5. figures/rendered/*.png（SVG 渲染预览，缺 cairosvg 时跳过）
6. assets/generated/covers/composed-*.png（封面成图与分隔横幅，供 1 复用）

封面与主题图 = assets/generated/covers 下的 AI 生成底图 + 本脚本程序化叠字。

用法：python build_exports.py
"""

from __future__ import annotations

import html
import json
import re
import sys
import zipfile
from datetime import date
from pathlib import Path
from typing import Iterable, Iterator

from PIL import Image, ImageDraw, ImageFont
from docx import Document
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor
from pptx import Presentation
from pptx.dml.color import RGBColor as PptRGBColor
from pptx.enum.shapes import MSO_AUTO_SHAPE_TYPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches as PptInches
from pptx.util import Pt as PptPt
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.cidfonts import UnicodeCIDFont
from reportlab.platypus import (
    Image as RLImage,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

try:  # cairosvg 依赖本机 cairo 动态库，任何失败都按“不可用”处理
    import cairosvg
except Exception:  # noqa: BLE001
    cairosvg = None


ROOT = Path(__file__).resolve().parent
MATERIALS = ROOT / "申报材料"
FIGURES = ROOT / "figures"
RENDERED = FIGURES / "rendered"
FACTS = json.loads((ROOT / "project-facts.json").read_text(encoding="utf-8"))

COLORS = {
    "ivory": "F7F2E8",
    "ink": "18231F",
    "muted": "56665F",
    "lime": "B7F34A",
    "coral": "FF786A",
    "blue": "4C78E8",
    "paper": "FFFDF8",
    "line": "D8DED9",
    "green": "2B6C55",
}

COVERS = ROOT / "assets" / "generated" / "covers"
PLAN_COVER_BASE = COVERS / "cover-plan-portrait.png"
THEME_BASE = COVERS / "cover-theme-landscape.png"
DIVIDER_BASES = [COVERS / "divider-a.png", COVERS / "divider-b.png", COVERS / "divider-c.png"]
COMPOSED_PLAN_COVER = COVERS / "composed-plan-cover.png"

# A4 竖版 300dpi 画布；divider 横幅按 PDF/DOCX 版心 170mm × 33mm 预裁
A4_CANVAS = (2480, 3508)
DIVIDER_BAND_MM = (170.0, 33.0)

YAHEI = Path(r"C:\Windows\Fonts\msyh.ttc")
YAHEI_BOLD = Path(r"C:\Windows\Fonts\msyhbd.ttc")

PLAN_TITLE = "青能管家"
PLAN_SUBTITLE = "基于校园既有用能数据的高校宿舍低碳生活服务平台"
PLAN_EVENT = "2026年“创青春”甘肃省青年创新创业大赛"
PLAN_TRACK = "消费新业态新模式新场景专项赛 · 创新组"
HONESTY_NOTE = (
    "真实性说明：当前为概念验证与软件 MVP，产品页面使用原型仿真数据；"
    "尚未接入真实校园系统，未声称完成真实试点、签约、营收或实测节能率。"
)
FOOTER_TEXT = "青能管家｜2026“创青春”项目计划书"


def rgb(hex_value: str) -> RGBColor:
    return RGBColor.from_string(hex_value)


def ppt_rgb(hex_value: str) -> PptRGBColor:
    return PptRGBColor.from_string(hex_value)


def ensure_dirs() -> None:
    MATERIALS.mkdir(parents=True, exist_ok=True)
    FIGURES.mkdir(parents=True, exist_ok=True)
    RENDERED.mkdir(parents=True, exist_ok=True)


# ---------------------------------------------------------------- Markdown 解析

def strip_markdown(value: str) -> str:
    value = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", value)
    value = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", value)
    value = value.replace("**", "").replace("`", "")
    return value.strip()


def markdown_blocks(lines: list[str]) -> Iterator[tuple[str, object]]:
    index = 0
    total = len(lines)
    while index < total:
        stripped = lines[index].strip()

        if stripped.startswith("```"):
            code_lines: list[str] = []
            index += 1
            while index < total and not lines[index].strip().startswith("```"):
                code_lines.append(lines[index].rstrip())
                index += 1
            index += 1
            yield "code", "\n".join(code_lines)
            continue

        if not stripped:
            index += 1
            continue

        if (
            stripped.startswith("|")
            and index + 1 < total
            and re.match(r"^\s*\|?[\s:\-|]+\|?\s*$", lines[index + 1])
        ):
            table_lines = [stripped]
            index += 2
            while index < total and lines[index].strip().startswith("|"):
                table_lines.append(lines[index].strip())
                index += 1
            rows = [
                [strip_markdown(cell.strip()) for cell in row.strip("|").split("|")]
                for row in table_lines
            ]
            yield "table", rows
            continue

        heading = re.match(r"^(#{1,6})\s+(.+)$", stripped)
        if heading:
            yield f"h{min(len(heading.group(1)), 3)}", heading.group(2).strip()
            index += 1
            continue

        if stripped.startswith(">"):
            yield "quote", stripped.lstrip("> ").strip()
            index += 1
            continue

        bullet = re.match(r"^[-*+]\s+(.+)$", stripped)
        if bullet:
            yield "bullet", bullet.group(1).strip()
            index += 1
            continue

        numbered = re.match(r"^\d+[.)、]\s*(.+)$", stripped)
        if numbered:
            yield "number", numbered.group(1).strip()
            index += 1
            continue

        if re.match(r"^(-{3,}|\*{3,})$", stripped):
            yield "rule", ""
            index += 1
            continue

        if stripped.startswith("!["):
            index += 1
            continue

        paragraph_lines = [stripped]
        index += 1
        while index < total:
            candidate = lines[index].strip()
            if (
                not candidate
                or candidate.startswith(("#", ">", "```", "|", "!["))
                or re.match(r"^[-*+]\s+", candidate)
                or re.match(r"^\d+[.)、]\s*", candidate)
                or re.match(r"^(-{3,}|\*{3,})$", candidate)
            ):
                break
            paragraph_lines.append(candidate)
            index += 1
        yield "paragraph", " ".join(paragraph_lines)


# ---------------------------------------------------------------- DOCX

def inline_runs(paragraph, text: str) -> None:
    pattern = re.compile(r"(\*\*.+?\*\*|`.+?`|\[.+?\]\(.+?\))")
    cursor = 0
    for match in pattern.finditer(text):
        if match.start() > cursor:
            paragraph.add_run(text[cursor : match.start()])
        token = match.group(0)
        if token.startswith("**"):
            run = paragraph.add_run(token[2:-2])
            run.bold = True
        elif token.startswith("`"):
            run = paragraph.add_run(token[1:-1])
            run.font.name = "Consolas"
            run.font.color.rgb = rgb(COLORS["green"])
        else:
            link_match = re.match(r"\[(.+?)\]\((.+?)\)", token)
            if link_match:
                run = paragraph.add_run(link_match.group(1))
                run.font.color.rgb = rgb(COLORS["blue"])
                run.underline = True
        cursor = match.end()
    if cursor < len(text):
        paragraph.add_run(text[cursor:])


def set_cell_shading(cell, fill: str) -> None:
    tc_pr = cell._tc.get_or_add_tcPr()
    shading = tc_pr.find(qn("w:shd"))
    if shading is None:
        shading = OxmlElement("w:shd")
        tc_pr.append(shading)
    shading.set(qn("w:fill"), fill)


def add_page_number(paragraph) -> None:
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = paragraph.add_run()
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    instruction = OxmlElement("w:instrText")
    instruction.set(qn("xml:space"), "preserve")
    instruction.text = "PAGE"
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    run._r.extend([begin, instruction, end])


def set_east_asian(style_or_run) -> None:
    element = style_or_run._element
    rpr = element.get_or_add_rPr() if hasattr(element, "get_or_add_rPr") else element.rPr
    if rpr is None:
        return
    fonts = rpr.find(qn("w:rFonts"))
    if fonts is None:
        fonts = OxmlElement("w:rFonts")
        rpr.append(fonts)
    fonts.set(qn("w:eastAsia"), "微软雅黑")


def configure_docx(document: Document) -> None:
    styles = document.styles
    normal = styles["Normal"]
    normal.font.name = "Microsoft YaHei"
    set_east_asian(normal)
    normal.font.size = Pt(10.5)
    normal.paragraph_format.line_spacing = 1.45
    normal.paragraph_format.space_after = Pt(6)

    for index, size in [(1, 20), (2, 15), (3, 12.5)]:
        style = styles[f"Heading {index}"]
        style.font.name = "Microsoft YaHei"
        set_east_asian(style)
        style.font.size = Pt(size)
        style.font.bold = True
        style.font.color.rgb = rgb(COLORS["ink"] if index != 2 else COLORS["green"])
        style.paragraph_format.space_before = Pt(14)
        style.paragraph_format.space_after = Pt(7)

    if "Quote Accent" not in [s.name for s in styles]:
        quote = styles.add_style("Quote Accent", WD_STYLE_TYPE.PARAGRAPH)
        quote.font.name = "Microsoft YaHei"
        set_east_asian(quote)
        quote.font.size = Pt(10)
        quote.font.color.rgb = rgb(COLORS["green"])
        quote.paragraph_format.left_indent = Cm(0.8)
        quote.paragraph_format.right_indent = Cm(0.4)
        quote.paragraph_format.space_before = Pt(6)
        quote.paragraph_format.space_after = Pt(8)

    for section in document.sections:
        section.top_margin = Cm(2.1)
        section.bottom_margin = Cm(1.9)
        section.left_margin = Cm(2.2)
        section.right_margin = Cm(2.0)
        # 封面页（首页）不显示页眉页脚
        section.different_first_page_header_footer = True
        section.first_page_header.paragraphs[0].text = ""
        section.first_page_footer.paragraphs[0].text = ""
        header = section.header.paragraphs[0]
        header.text = FOOTER_TEXT
        header.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        for run in header.runs:
            run.font.name = "Microsoft YaHei"
            run.font.size = Pt(8)
            run.font.color.rgb = rgb(COLORS["muted"])
        add_page_number(section.footer.paragraphs[0])


def add_docx_cover(document: Document, cover_path: Path) -> None:
    """满页图片封面：版心内宽度最大化（16.8cm，等比高约 23.8cm），居中。"""
    paragraph = document.add_paragraph()
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    paragraph.paragraph_format.space_before = Pt(0)
    paragraph.paragraph_format.space_after = Pt(0)
    paragraph.paragraph_format.line_spacing = 1.0
    paragraph.add_run().add_picture(str(cover_path), width=Cm(16.8))
    document.add_page_break()


def add_docx_toc(document: Document) -> None:
    heading = document.add_paragraph()
    run = heading.add_run("目录")
    run.font.name = "Microsoft YaHei"
    set_east_asian(run)
    run.font.bold = True
    run.font.size = Pt(20)
    run.font.color.rgb = rgb(COLORS["ink"])
    heading.paragraph_format.space_after = Pt(14)

    field = document.add_paragraph()
    run = field.add_run()
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    begin.set(qn("w:dirty"), "true")
    instruction = OxmlElement("w:instrText")
    instruction.set(qn("xml:space"), "preserve")
    instruction.text = ' TOC \\o "1-2" \\h \\z \\u '
    separate = OxmlElement("w:fldChar")
    separate.set(qn("w:fldCharType"), "separate")
    placeholder = OxmlElement("w:t")
    placeholder.text = "（目录占位：请在 Word 中全选后按 F9 生成）"
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    run._r.extend([begin, instruction, separate, placeholder, end])

    hint = document.add_paragraph()
    run = hint.add_run("提示：在 Word 中按 Ctrl+A 全选后按 F9，即可更新目录条目与页码。")
    run.font.size = Pt(8.5)
    run.font.color.rgb = rgb(COLORS["muted"])
    document.add_page_break()


def add_docx_divider_banner(document: Document, banner_path: Path) -> None:
    paragraph = document.add_paragraph()
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    paragraph.paragraph_format.space_before = Pt(0)
    paragraph.paragraph_format.space_after = Pt(4)
    paragraph.paragraph_format.line_spacing = 1.0
    paragraph.add_run().add_picture(str(banner_path), width=Cm(16.8))


def markdown_to_docx(
    markdown_path: Path, output_path: Path, cover_path: Path, banner_paths: list[Path]
) -> None:
    document = Document()
    configure_docx(document)
    add_docx_cover(document, cover_path)
    add_docx_toc(document)

    lines = markdown_path.read_text(encoding="utf-8").splitlines()
    skipped_first_title = False
    h1_count = 0
    content_emitted = False  # 标题后的扉页内容（副标题/申报信息/真实性声明）独占一页
    for kind, payload in markdown_blocks(lines):
        if kind == "h1" and not skipped_first_title:
            skipped_first_title = True
            continue
        if kind != "h1":
            content_emitted = True
        if kind == "h1":
            if h1_count or content_emitted:
                document.add_page_break()
            if banner_paths:
                add_docx_divider_banner(document, banner_paths[h1_count % len(banner_paths)])
            paragraph = document.add_paragraph(style="Heading 1")
            inline_runs(paragraph, str(payload))
            if h1_count == 0:
                notice = document.add_paragraph(style="Quote Accent")
                notice.add_run(HONESTY_NOTE)
            h1_count += 1
        elif kind in {"h2", "h3"}:
            paragraph = document.add_paragraph(style=f"Heading {kind[1:]}")
            inline_runs(paragraph, str(payload))
        elif kind == "paragraph":
            paragraph = document.add_paragraph()
            paragraph.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            inline_runs(paragraph, str(payload))
        elif kind == "quote":
            paragraph = document.add_paragraph(style="Quote Accent")
            inline_runs(paragraph, str(payload))
        elif kind == "bullet":
            paragraph = document.add_paragraph(style="List Bullet")
            inline_runs(paragraph, str(payload))
        elif kind == "number":
            paragraph = document.add_paragraph(style="List Number")
            inline_runs(paragraph, str(payload))
        elif kind == "code":
            paragraph = document.add_paragraph()
            run = paragraph.add_run(str(payload))
            run.font.name = "Consolas"
            run.font.size = Pt(8.5)
            shading = OxmlElement("w:shd")
            shading.set(qn("w:fill"), "F1F4F2")
            paragraph._p.get_or_add_pPr().append(shading)
        elif kind == "table":
            rows = payload  # type: ignore[assignment]
            if not rows:
                continue
            width = max(len(row) for row in rows)
            table = document.add_table(rows=len(rows), cols=width)
            table.alignment = WD_TABLE_ALIGNMENT.CENTER
            table.style = "Table Grid"
            for row_index, row in enumerate(rows):
                for column_index in range(width):
                    cell = table.cell(row_index, column_index)
                    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
                    cell.text = row[column_index] if column_index < len(row) else ""
                    if row_index == 0:
                        set_cell_shading(cell, COLORS["ink"])
                    for paragraph in cell.paragraphs:
                        paragraph.paragraph_format.space_after = Pt(2)
                        for run in paragraph.runs:
                            run.font.name = "Microsoft YaHei"
                            run.font.size = Pt(8.5)
                            if row_index == 0:
                                run.font.bold = True
                                run.font.color.rgb = rgb(COLORS["paper"])
            document.add_paragraph()
        elif kind == "rule":
            paragraph = document.add_paragraph("● ● ●")
            paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
            for run in paragraph.runs:
                run.font.size = Pt(8)
                run.font.color.rgb = rgb(COLORS["lime"])

    core = document.core_properties
    core.title = "青能管家项目计划书"
    core.subject = "2026年“创青春”甘肃省青年创新创业大赛"
    core.author = "青能管家项目团队"
    document.save(output_path)


# ---------------------------------------------------------------- PDF

def pdf_inline(text: str) -> str:
    """先提取加粗片段，再整体转义，避免标签被转义掉。"""
    parts = re.split(r"(\*\*.+?\*\*)", strip_markdown_keep_bold(text))
    rendered: list[str] = []
    for part in parts:
        if part.startswith("**") and part.endswith("**"):
            rendered.append(f"<b>{html.escape(part[2:-2])}</b>")
        else:
            rendered.append(html.escape(part))
    return "".join(rendered)


def strip_markdown_keep_bold(value: str) -> str:
    value = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", value)
    value = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", value)
    value = value.replace("`", "")
    return value.strip()


def markdown_to_pdf(
    markdown_path: Path, output_path: Path, cover_path: Path, banner_paths: list[Path]
) -> None:
    pdfmetrics.registerFont(UnicodeCIDFont("STSong-Light"))
    pdfmetrics.registerFontFamily(
        "STSong-Light",
        normal="STSong-Light",
        bold="STSong-Light",
        italic="STSong-Light",
        boldItalic="STSong-Light",
    )
    styles = getSampleStyleSheet()
    body = ParagraphStyle(
        "CNBody",
        parent=styles["BodyText"],
        fontName="STSong-Light",
        fontSize=10.5,
        leading=17.2,
        textColor=colors.HexColor(f"#{COLORS['ink']}"),
        alignment=TA_JUSTIFY,
        spaceAfter=6,
    )
    headings = {
        "h1": ParagraphStyle(
            "CNH1", parent=body, fontSize=19, leading=25, spaceBefore=14, spaceAfter=10
        ),
        "h2": ParagraphStyle(
            "CNH2",
            parent=body,
            fontSize=14.5,
            leading=19,
            spaceBefore=12,
            spaceAfter=7,
            textColor=colors.HexColor(f"#{COLORS['green']}"),
        ),
        "h3": ParagraphStyle(
            "CNH3", parent=body, fontSize=11.5, leading=16, spaceBefore=9, spaceAfter=5
        ),
    }
    quote = ParagraphStyle(
        "CNQuote",
        parent=body,
        leftIndent=8 * mm,
        rightIndent=4 * mm,
        borderColor=colors.HexColor(f"#{COLORS['lime']}"),
        borderWidth=1.2,
        borderPadding=6,
        backColor=colors.HexColor("#F2F7E8"),
        textColor=colors.HexColor(f"#{COLORS['green']}"),
    )
    bullet = ParagraphStyle(
        "CNBullet", parent=body, leftIndent=5 * mm, firstLineIndent=-3 * mm
    )

    def page_decor(canvas, doc) -> None:
        canvas.saveState()
        if doc.page == 1:
            # 首页为满版图片封面（成图与 A4 同比例，无拉伸），不加页眉页脚
            canvas.drawImage(str(cover_path), 0, 0, width=A4[0], height=A4[1])
            canvas.restoreState()
            return
        canvas.setStrokeColor(colors.HexColor(f"#{COLORS['line']}"))
        canvas.line(20 * mm, 16 * mm, 190 * mm, 16 * mm)
        canvas.setFont("STSong-Light", 7.5)
        canvas.setFillColor(colors.HexColor(f"#{COLORS['muted']}"))
        canvas.drawString(20 * mm, 10 * mm, FOOTER_TEXT)
        canvas.drawRightString(190 * mm, 10 * mm, str(doc.page))
        canvas.restoreState()

    document = SimpleDocTemplate(
        str(output_path),
        pagesize=A4,
        rightMargin=19 * mm,
        leftMargin=21 * mm,
        topMargin=19 * mm,
        bottomMargin=21 * mm,
        title="青能管家项目计划书",
        author="青能管家项目团队",
    )
    # 首页由 page_decor 绘制满版封面成图；story 从第 2 页开始排文
    story: list = [PageBreak()]

    lines = markdown_path.read_text(encoding="utf-8").splitlines()
    skipped_first_title = False
    h1_count = 0
    for kind, payload in markdown_blocks(lines):
        if kind == "h1" and not skipped_first_title:
            skipped_first_title = True
            continue
        if kind in headings:
            if kind == "h1":
                # 章级标题另起新页，章首页顶部铺 divider 横幅（a/b/c 按 h1 顺序轮换）；
                # 若封面后已有扉页内容（len>1），首章同样先分页
                if h1_count or len(story) > 1:
                    story.append(PageBreak())
                if banner_paths:
                    banner = banner_paths[h1_count % len(banner_paths)]
                    story.append(
                        RLImage(str(banner), width=170 * mm, height=33 * mm)
                    )
                    story.append(Spacer(1, 4 * mm))
                story.append(Paragraph(pdf_inline(str(payload)), headings["h1"]))
                if h1_count == 0:
                    story.append(Paragraph(html.escape(HONESTY_NOTE), quote))
                h1_count += 1
                continue
            story.append(Paragraph(pdf_inline(str(payload)), headings[kind]))
        elif kind == "paragraph":
            story.append(Paragraph(pdf_inline(str(payload)), body))
        elif kind == "quote":
            story.append(Paragraph(pdf_inline(str(payload)), quote))
        elif kind in {"bullet", "number"}:
            marker = "•" if kind == "bullet" else "—"
            story.append(Paragraph(f"{marker} {pdf_inline(str(payload))}", bullet))
        elif kind == "code":
            story.append(
                Paragraph(html.escape(str(payload)).replace("\n", "<br/>"), quote)
            )
        elif kind == "table":
            rows = payload  # type: ignore[assignment]
            if not rows:
                continue
            width = max(len(row) for row in rows)
            cell_style = ParagraphStyle("Cell", parent=body, fontSize=7.3, leading=10, spaceAfter=0)
            data = []
            for row in rows:
                padded = list(row) + [""] * (width - len(row))
                data.append([Paragraph(html.escape(cell), cell_style) for cell in padded])
            column_width = 169 * mm / width
            table = Table(data, colWidths=[column_width] * width, repeatRows=1)
            table.setStyle(
                TableStyle(
                    [
                        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor(f"#{COLORS['ink']}")),
                        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                        ("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor(f"#{COLORS['line']}")),
                        ("VALIGN", (0, 0), (-1, -1), "TOP"),
                        ("LEFTPADDING", (0, 0), (-1, -1), 4),
                        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
                        ("TOPPADDING", (0, 0), (-1, -1), 4),
                        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                        (
                            "ROWBACKGROUNDS",
                            (0, 1),
                            (-1, -1),
                            [colors.white, colors.HexColor("#F7F8F5")],
                        ),
                    ]
                )
            )
            story.extend([table, Spacer(1, 3 * mm)])
        elif kind == "rule":
            story.append(Spacer(1, 4 * mm))

    document.build(story, onFirstPage=page_decor, onLaterPages=page_decor)


# ---------------------------------------------------------------- 视觉合成（封面 / 分隔横幅 / 主题图）

def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    path = YAHEI_BOLD if bold and YAHEI_BOLD.exists() else YAHEI
    if path.exists():
        return ImageFont.truetype(str(path), size=size)
    return ImageFont.load_default()


def load_base_image(path: Path) -> Image.Image:
    if not path.exists():
        raise FileNotFoundError(f"缺少 AI 封面底图：{path}")
    return Image.open(path).convert("RGB")


def cover_crop(image: Image.Image, width: int, height: int) -> Image.Image:
    """等比缩放至完全覆盖目标框后居中裁剪，避免拉伸变形。"""
    scale = max(width / image.width, height / image.height)
    resized = image.resize(
        (round(image.width * scale), round(image.height * scale)),
        Image.Resampling.LANCZOS,
    )
    left = (resized.width - width) // 2
    top = (resized.height - height) // 2
    return resized.crop((left, top, left + width, top + height))


def draw_centered(draw: ImageDraw.ImageDraw, y: int, text: str, fnt, fill, *, canvas_width: int, tracking: int = 0) -> None:
    if tracking <= 0:
        width = draw.textlength(text, font=fnt)
        draw.text(((canvas_width - width) / 2, y), text, font=fnt, fill=fill)
        return
    widths = [draw.textlength(char, font=fnt) for char in text]
    total = sum(widths) + tracking * (len(text) - 1)
    x = (canvas_width - total) / 2
    for char, char_width in zip(text, widths):
        draw.text((x, y), char, font=fnt, fill=fill)
        x += char_width + tracking


def compose_plan_cover() -> Path:
    """cover-plan-portrait 底图 + 程序叠字 → 完整 A4 竖版封面成图。

    底图上部约 37% 为象牙留白（README 叠字区），承载标题组；
    底部人物区以墨绿页脚带收束，放团队信息与真实性小字。
    """
    canvas = cover_crop(load_base_image(PLAN_COVER_BASE), *A4_CANVAS)
    draw = ImageDraw.Draw(canvas)
    width = A4_CANVAS[0]
    ink = f"#{COLORS['ink']}"
    ivory = f"#{COLORS['ivory']}"

    # 顶部标题组（README 主标题区 y=140–580、副标题区 y=600–760，映射到 300dpi 画布）
    draw_centered(draw, 292, PLAN_EVENT, font(54), f"#{COLORS['muted']}", canvas_width=width)
    draw_centered(draw, 470, PLAN_TITLE, font(336, bold=True), ink, canvas_width=width, tracking=44)
    rule_width = 220
    draw.rounded_rectangle(
        ((width - rule_width) // 2, 926, (width + rule_width) // 2, 942),
        radius=8,
        fill=f"#{COLORS['lime']}",
    )
    draw_centered(draw, 1010, PLAN_SUBTITLE, font(78), ink, canvas_width=width)

    badge_font = font(58, bold=True)
    badge_width = draw.textlength(PLAN_TRACK, font=badge_font)
    pad_x, pad_y = 66, 32
    badge_top = 1176
    badge_height = 58 + pad_y * 2
    draw.rounded_rectangle(
        (
            (width - badge_width) / 2 - pad_x,
            badge_top,
            (width + badge_width) / 2 + pad_x,
            badge_top + badge_height,
        ),
        radius=badge_height // 2,
        fill=ink,
    )
    draw_centered(draw, badge_top + pad_y - 4, PLAN_TRACK, badge_font, f"#{COLORS['paper']}", canvas_width=width)

    # 底部墨绿页脚带：覆盖底图人物密集区，与深色楼体呼应
    band_top = 3082
    draw.rectangle((0, band_top, width, A4_CANVAS[1]), fill=ink)
    draw.rectangle((0, band_top, width, band_top + 12), fill=f"#{COLORS['lime']}")
    meta_font = font(54)
    draw_centered(draw, band_top + 66, "参赛团队：【待填写】　　指导教师：【待填写】", meta_font, ivory, canvas_width=width)
    draw_centered(draw, band_top + 154, "申报单位：【待填写】　　2026年8月", meta_font, ivory, canvas_width=width)
    honesty_font = font(32)
    first, second = HONESTY_NOTE.split("；", 1)
    draw_centered(draw, band_top + 252, first + "；", honesty_font, "#BAC6C0", canvas_width=width)
    draw_centered(draw, band_top + 306, second, honesty_font, "#BAC6C0", canvas_width=width)

    canvas.save(COMPOSED_PLAN_COVER, optimize=True)
    return COMPOSED_PLAN_COVER


def compose_divider_strips() -> list[Path]:
    """把三张 16:9 divider 预裁成版心横幅（170mm×33mm 比例），避免插入时拉伸。

    divider-a/b 视觉元素分布在中部两翼，取居中横带；
    divider-c 校园全景压底，取底部横带。
    """
    band_ratio = DIVIDER_BAND_MM[0] / DIVIDER_BAND_MM[1]
    anchors = {"divider-a": 0.5, "divider-b": 0.5, "divider-c": 1.0}
    strips: list[Path] = []
    for base_path in DIVIDER_BASES:
        image = load_base_image(base_path)
        band_height = round(image.width / band_ratio)
        top = round((image.height - band_height) * anchors.get(base_path.stem, 0.5))
        strip = image.crop((0, top, image.width, top + band_height))
        target = COVERS / f"composed-{base_path.stem}-band.png"
        strip.save(target, optimize=True)
        strips.append(target)
    return strips


def create_theme_images() -> tuple[Path, Path, Path]:
    """cover-theme-landscape 底图 + 左侧圆角标题卡 → 项目主题图三格式。"""
    png_path = MATERIALS / "青能管家_项目主题图.png"
    jpg_path = MATERIALS / "青能管家_项目主题图.jpg"
    pdf_path = MATERIALS / "青能管家_项目主题图.pdf"

    canvas = cover_crop(load_base_image(THEME_BASE), 1920, 1080)

    overlay = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    # 标题卡置于左侧负空间（README 建议 x=100–720，y=160–780），低遮蔽保留纸张纹理
    draw.rounded_rectangle((96, 132, 764, 828), radius=44, fill=(255, 253, 248, 216), outline=(216, 222, 217, 255), width=2)
    draw.rounded_rectangle((96, 132, 115, 828), radius=9, fill=(183, 243, 74, 255))
    draw.text((160, 176), "青能管家", font=font(96, bold=True), fill=f"#{COLORS['ink']}")
    draw.text(
        (162, 318),
        "让用能看得懂，\n让低碳有反馈。",
        font=font(56, bold=True),
        fill=f"#{COLORS['ink']}",
        spacing=20,
    )
    draw.text(
        (164, 506),
        "基于校园既有用能数据的\n高校宿舍低碳生活服务平台",
        font=font(30),
        fill=f"#{COLORS['muted']}",
        spacing=12,
    )
    badge_font = font(24, bold=True)
    badge_width = draw.textlength(PLAN_TRACK, font=badge_font)
    draw.rounded_rectangle((162, 636, 162 + badge_width + 64, 700), radius=32, fill=f"#{COLORS['ink']}")
    draw.text((194, 653), PLAN_TRACK, font=badge_font, fill=f"#{COLORS['paper']}")
    draw.text(
        (164, 736),
        "当前为原型仿真数据 · 尚未接入真实校园系统",
        font=font(22),
        fill=f"#{COLORS['green']}",
    )
    composed = Image.alpha_composite(canvas.convert("RGBA"), overlay).convert("RGB")
    composed.save(png_path, optimize=True)
    composed.save(jpg_path, quality=92, optimize=True, progressive=True)
    composed.save(pdf_path, "PDF", resolution=150.0)
    return png_path, jpg_path, pdf_path


def render_svgs() -> None:
    if not cairosvg:
        print("[提示] cairosvg 不可用，跳过 SVG 渲染预览。")
        return
    for svg in sorted(FIGURES.glob("*.svg")):
        target = RENDERED / f"{svg.stem}.png"
        try:
            cairosvg.svg2png(url=str(svg), write_to=str(target), output_width=1600)
        except Exception as exc:  # noqa: BLE001
            print(f"[警告] SVG 渲染失败：{svg.name}：{exc}")


# ---------------------------------------------------------------- PPTX

class Deck:
    def __init__(self) -> None:
        self.prs = Presentation()
        self.prs.slide_width = PptInches(13.333333)
        self.prs.slide_height = PptInches(7.5)

    def add_base(self, section: str, number: int, dark: bool = False):
        slide = self.prs.slides.add_slide(self.prs.slide_layouts[6])
        background = COLORS["ink"] if dark else COLORS["ivory"]
        slide.background.fill.solid()
        slide.background.fill.fore_color.rgb = ppt_rgb(background)
        self.text(
            slide, 0.55, 0.30, 6.5, 0.24, section.upper(), 8,
            COLORS["lime"] if dark else COLORS["green"], bold=True,
        )
        self.text(
            slide, 12.15, 7.05, 0.55, 0.2, f"{number:02d}", 8,
            COLORS["paper"] if dark else COLORS["muted"], align=PP_ALIGN.RIGHT,
        )
        self.text(
            slide, 0.55, 7.05, 8.5, 0.2,
            "青能管家 · 2026 创青春 · 产品数据为原型仿真，市场财务为模型测算",
            7.5, COLORS["paper"] if dark else COLORS["muted"],
        )
        return slide

    def text(
        self,
        slide,
        x: float,
        y: float,
        w: float,
        h: float,
        value: str,
        size: float,
        color: str,
        *,
        bold: bool = False,
        align=PP_ALIGN.LEFT,
        valign=MSO_ANCHOR.TOP,
    ):
        box = slide.shapes.add_textbox(PptInches(x), PptInches(y), PptInches(w), PptInches(h))
        frame = box.text_frame
        frame.clear()
        frame.word_wrap = True
        frame.margin_left = 0
        frame.margin_right = 0
        frame.margin_top = 0
        frame.margin_bottom = 0
        frame.vertical_anchor = valign
        first = True
        for line in value.split("\n"):
            paragraph = frame.paragraphs[0] if first else frame.add_paragraph()
            first = False
            paragraph.alignment = align
            paragraph.line_spacing = 1.12
            run = paragraph.add_run()
            run.text = line
            run.font.name = "Microsoft YaHei"
            run.font.size = PptPt(size)
            run.font.bold = bold
            run.font.color.rgb = ppt_rgb(color)
        return box

    def round_rect(
        self,
        slide,
        x: float,
        y: float,
        w: float,
        h: float,
        fill: str,
        *,
        shape_type=MSO_AUTO_SHAPE_TYPE.ROUNDED_RECTANGLE,
        line: str | None = None,
    ):
        shape = slide.shapes.add_shape(
            shape_type, PptInches(x), PptInches(y), PptInches(w), PptInches(h)
        )
        shape.fill.solid()
        shape.fill.fore_color.rgb = ppt_rgb(fill)
        shape.line.color.rgb = ppt_rgb(line or fill)
        shape.shadow.inherit = False
        return shape

    def title(self, slide, value: str, *, dark: bool = False, y: float = 0.72, size: float = 27):
        return self.text(
            slide, 0.55, y, 12.2, 0.85, value, size,
            COLORS["paper"] if dark else COLORS["ink"], bold=True,
        )

    def card(
        self,
        slide,
        x: float,
        y: float,
        w: float,
        h: float,
        kicker: str,
        heading: str,
        body: str,
        *,
        accent: str = "lime",
        dark: bool = False,
    ):
        fill = "24322D" if dark else "FFFDF8"
        self.round_rect(slide, x, y, w, h, fill, line="3B4A44" if dark else "E0E4DF")
        self.round_rect(slide, x + 0.20, y + 0.22, 0.13, 0.45, COLORS[accent])
        self.text(
            slide, x + 0.48, y + 0.24, w - 0.7, 0.25, kicker, 8,
            COLORS["lime"] if dark else COLORS["green"], bold=True,
        )
        self.text(
            slide, x + 0.22, y + 0.75, w - 0.44, 0.5, heading, 16,
            COLORS["paper"] if dark else COLORS["ink"], bold=True,
        )
        self.text(
            slide, x + 0.22, y + 1.32, w - 0.44, h - 1.5, body, 9.5,
            "BAC6C0" if dark else COLORS["muted"],
        )

    def save(self, path: Path) -> None:
        self.prs.save(path)


def create_pptx(output_path: Path, theme_path: Path) -> None:
    deck = Deck()

    # 1 封面
    slide = deck.add_base("QINGNENG GUANJIA", 1, dark=True)
    if theme_path.exists():
        slide.shapes.add_picture(
            str(theme_path), 0, 0,
            width=deck.prs.slide_width, height=deck.prs.slide_height,
        )
    deck.round_rect(slide, 0.55, 0.65, 6.15, 5.9, "F7F2E8")
    deck.text(slide, 0.92, 1.02, 5.4, 0.32, "2026“创青春”甘肃省青年创新创业大赛", 9, COLORS["green"], bold=True)
    deck.text(slide, 0.92, 1.62, 5.3, 0.95, "青能管家", 38, COLORS["ink"], bold=True)
    deck.text(slide, 0.92, 2.62, 4.9, 1.28, "让用能看得懂，\n让低碳有反馈。", 23, COLORS["ink"], bold=True)
    deck.text(slide, 0.92, 4.12, 4.95, 0.78, "基于校园既有用能数据的\n高校宿舍低碳生活服务平台", 13, COLORS["muted"])
    deck.round_rect(slide, 0.92, 5.22, 3.1, 0.48, COLORS["ink"])
    deck.text(slide, 1.12, 5.34, 2.85, 0.2, "消费新业态专项赛 · 创新组", 8.5, COLORS["paper"], bold=True)
    deck.text(slide, 0.92, 5.98, 5.2, 0.45, "团队：【待填写】  指导教师：【待填写】\n产品演示均为原型仿真数据", 8, COLORS["green"])

    # 2 问题
    slide = deck.add_base("01 / PROBLEM", 2)
    deck.title(slide, "数据早已产生，学生却看不懂自己的用电")
    deck.text(slide, 0.55, 1.62, 7.0, 1.6, "高校宿舍的分户计量数据，\n长期停留在收费与管理后台。", 27, COLORS["ink"], bold=True)
    deck.text(
        slide, 0.55, 3.6, 6.6, 0.85,
        "学生真正想知道的不是电流和电压，\n而是“今天用了多少、为什么偏高、怎样改善”。",
        13, COLORS["muted"],
    )
    deck.card(slide, 7.65, 1.45, 2.35, 3.9, "学生侧", "看不见", "缺少趋势、原因与行动反馈。\n\n倡议有了，但日常行为难持续。", accent="lime")
    deck.card(slide, 10.2, 1.45, 2.35, 3.9, "学校侧", "难评价", "已有计量，却难回答学生是否参与、活动是否有效。", accent="coral")
    deck.text(slide, 0.55, 5.75, 11.9, 0.5, "问题不是“没有数据”，而是缺少面向学生的最后一公里。", 13, COLORS["green"], bold=True)

    # 3 机会
    slide = deck.add_base("02 / OPPORTUNITY", 3, dark=True)
    deck.title(slide, "把后台计量，转化为青年低碳生活服务", dark=True)
    items = [
        ("已有基础", "2,952 所", "全国普通高等学校\n（截至2026年6月）", "blue"),
        ("服务人群", "3,953.96 万", "全国普通、职业本专科\n在校生（2025年）", "lime"),
        ("政策方向", "实时跟踪", "绿色校园鼓励能耗监测\n与精准分析", "coral"),
    ]
    for index, (kicker, number, body, accent) in enumerate(items):
        deck.card(slide, 0.55 + index * 4.15, 1.65, 3.75, 3.7, kicker, number, body, accent=accent, dark=True)
    deck.text(
        slide, 0.55, 5.75, 12.2, 0.6,
        "来源：教育部《全国高等学校名单（截至2026年6月17日）》《2025年全国教育事业发展统计公报》"
        "《绿色低碳发展国民教育体系建设实施方案》。",
        8.5, "BAC6C0",
    )

    # 4 产品
    slide = deck.add_base("03 / PRODUCT", 4)
    deck.title(slide, "青能管家：一层轻量服务，连接学生与学校")
    steps = [
        ("01", "数据适配", "API / 文件 / 只读视图"),
        ("02", "时序分析", "动态基线与可解释规则"),
        ("03", "学生反馈", "趋势、提醒、建议、积分"),
        ("04", "学校闭环", "统计、复核、活动评价"),
    ]
    for index, (number, heading, body) in enumerate(steps):
        x = 0.55 + index * 3.05
        deck.round_rect(slide, x, 1.75, 2.65, 3.25, "FFFDF8", line="D8DED9")
        deck.text(slide, x + 0.22, 2.0, 0.7, 0.35, number, 11, COLORS["green"], bold=True)
        deck.text(slide, x + 0.22, 2.72, 2.2, 0.5, heading, 18, COLORS["ink"], bold=True)
        deck.text(slide, x + 0.22, 3.45, 2.2, 0.75, body, 10, COLORS["muted"])
        if index < 3:
            deck.text(slide, x + 2.68, 3.02, 0.4, 0.35, "→", 18, COLORS["green"], bold=True, align=PP_ALIGN.CENTER)
    deck.round_rect(slide, 0.55, 5.45, 12.0, 0.82, "18231F")
    deck.text(
        slide, 0.85, 5.7, 11.4, 0.3,
        "不再造电表 · 不替代能源平台 · 不发送控制指令 · 只提供辅助提示与人工复核线索",
        11, COLORS["paper"], bold=True, align=PP_ALIGN.CENTER,
    )

    # 5 学生体验
    slide = deck.add_base("04 / STUDENT EXPERIENCE", 5)
    deck.title(slide, "学生端只回答四个生活问题")
    questions = [
        ("今天用了多少？", "3.6 kWh", "主数字，10秒看懂"),
        ("是否比平时高？", "较基线 -14%", "与自身历史比较"),
        ("为什么提醒？", "持续高于同时段", "给出依据，不猜电器"),
        ("改善带来什么？", "+80 积分", "记录改变，不道德排名"),
    ]
    for index, (question, answer, note) in enumerate(questions):
        x = 0.55 + (index % 2) * 6.05
        y = 1.55 + (index // 2) * 2.45
        deck.round_rect(slide, x, y, 5.72, 2.1, "FFFDF8", line="D8DED9")
        deck.text(slide, x + 0.3, y + 0.25, 3.2, 0.3, question, 11, COLORS["muted"])
        deck.text(slide, x + 0.3, y + 0.75, 3.3, 0.55, answer, 22, COLORS["ink"], bold=True)
        deck.text(slide, x + 3.55, y + 0.84, 1.95, 0.6, note, 9.2, COLORS["green"], bold=True)
    deck.text(
        slide, 0.55, 6.55, 11.9, 0.3,
        "页面展示均为原型仿真数据；正式上线以学校授权数据条件为准。碳排折算采用甘肃2023年电力平均因子0.4471 kgCO₂/kWh（估算口径）。",
        8.5, COLORS["muted"],
    )

    # 6 学校价值
    slide = deck.add_base("05 / SCHOOL VALUE", 6, dark=True)
    deck.title(slide, "学校购买的不是一张“省电报表”", dark=True)
    values = [
        ("学生服务", "把抽象倡议转为每天可理解的反馈"),
        ("低碳教育", "数据—行为—结果—激励形成育人闭环"),
        ("管理辅助", "筛选持续偏高事件，形成人工复核线索"),
        ("活动评价", "固定基线、有效样本、前后变化可复算"),
    ]
    for index, (heading, body) in enumerate(values):
        x = 0.55 + (index % 2) * 6.08
        y = 1.55 + (index // 2) * 2.35
        deck.card(slide, x, y, 5.72, 2.0, f"0{index + 1}", heading, body, accent="lime" if index != 2 else "coral", dark=True)
    deck.text(
        slide, 0.55, 6.35, 12.0, 0.4,
        "经济价值 + 学生服务 + 管理价值 + 教育价值 + 社会价值",
        14, COLORS["lime"], bold=True, align=PP_ALIGN.CENTER,
    )

    # 7 行为闭环
    slide = deck.add_base("06 / CLOSED LOOP", 7)
    deck.title(slide, "核心不是看板，而是可验证的行为闭环")
    loop = [
        ("数据", "宿舍分户用能"),
        ("反馈", "看懂趋势"),
        ("行为", "检查调整"),
        ("激励", "任务积分"),
        ("改善", "后续验证"),
    ]
    for index, (heading, body) in enumerate(loop):
        x = 0.65 + index * 2.48
        deck.round_rect(slide, x, 2.05, 1.83, 1.83, "18231F")
        deck.text(slide, x, 2.5, 1.83, 0.45, heading, 18, COLORS["paper"], bold=True, align=PP_ALIGN.CENTER)
        deck.text(slide, x, 3.06, 1.83, 0.3, body, 9, COLORS["lime"], align=PP_ALIGN.CENTER)
        if index < 4:
            deck.text(slide, x + 1.85, 2.72, 0.6, 0.35, "→", 18, COLORS["green"], bold=True, align=PP_ALIGN.CENTER)
    deck.round_rect(slide, 1.45, 4.65, 10.45, 1.12, "FFFDF8", line="D8DED9")
    deck.text(
        slide, 1.75, 4.95, 9.85, 0.5,
        "每周完成“查看反馈 → 采取/确认行动 → 获得后续结果”的活跃宿舍数",
        14, COLORS["ink"], bold=True, align=PP_ALIGN.CENTER,
    )
    deck.text(slide, 1.75, 5.48, 9.85, 0.25, "建议北极星指标 · 待真实试点验证", 8.5, COLORS["green"], align=PP_ALIGN.CENTER)

    # 8 差异化
    slide = deck.add_base("07 / DIFFERENTIATION", 8)
    deck.title(slide, "别人解决“怎么测”，我们解决“学生怎么参与”")
    rows = [
        ("智能电表", "怎么测", "计量与采集", "硬件与协议"),
        ("能源管理平台", "学校怎么看", "监测、收费、能管", "后台管理"),
        ("用电安全系统", "怎么控制与防护", "识别与通断", "安全控制"),
        ("青能管家", "学生怎么理解并改变", "反馈、建议、激励、评价", "青年生活服务"),
    ]
    y0 = 1.55
    for index, row in enumerate(rows):
        fill = "18231F" if index == 3 else ("FFFDF8" if index % 2 == 0 else "F0F3EF")
        deck.round_rect(slide, 0.55, y0 + index * 1.12, 12.0, 0.86, fill, line=fill)
        offsets = [0.25, 2.55, 5.85, 9.4]
        widths = [2.2, 3.2, 3.4, 2.4]
        for column, value in enumerate(row):
            deck.text(
                slide,
                0.55 + offsets[column],
                y0 + index * 1.12 + 0.27,
                widths[column],
                0.32,
                value,
                9.5 if column else 10.5,
                COLORS["paper"] if index == 3 else (COLORS["green"] if column == 1 else COLORS["ink"]),
                bold=column in {0, 1},
            )
    deck.text(
        slide, 0.55, 6.35, 12.0, 0.35,
        "差异化壁垒：多系统数据适配 + 学生行为服务 + 校园低碳活动机制 + 长期落地数据",
        12, COLORS["green"], bold=True, align=PP_ALIGN.CENTER,
    )

    # 9 商业模式
    slide = deck.add_base("08 / BUSINESS", 9, dark=True)
    deck.title(slide, "学校付费，学生免费：从单楼试点开始", dark=True)
    deck.card(
        slide, 0.55, 1.55, 3.65, 4.8, "客户", "B2B2C",
        "高校后勤 / 公寓 / 能源 /\n绿色校园部门购买\n\n学生免费使用", accent="lime", dark=True,
    )
    deck.card(
        slide, 4.45, 1.55, 3.65, 4.8, "定价", "4.8—25 万/年",
        "SaaS：基础费3万 + 床位×4—8元\n典型8万/校/年\n\n接口部署：2—8万一次性\n单楼试点：1.5—3万/3个月",
        accent="blue", dark=True,
    )
    deck.card(
        slide, 8.35, 1.55, 4.2, 4.8, "三年基准情景", "第3年 19 校",
        "收入 200 万元\n毛利 139.4 万元\nEBITDA +4.4 万元（接近盈亏平衡）\n\n模型测算目标，非已实现业绩",
        accent="coral", dark=True,
    )

    # 10 试点路线
    slide = deck.add_base("09 / PILOT", 10)
    deck.title(slide, "先证明数据可接、学生愿用、学校愿续费")
    phases = [
        ("现在", "概念验证", "仿真 MVP\n明确能力边界"),
        ("0—3月", "小范围验证", "脱敏数据样例\n数据授权协议"),
        ("3—6月", "一栋楼试点", "300—1000间\n一个学期"),
        ("6—12月", "校内扩容", "多楼栋\n形成案例"),
        ("12月后", "区域复制", "甘肃/西北\n标准连接器"),
    ]
    for index, (when, heading, body) in enumerate(phases):
        x = 0.55 + index * 2.46
        deck.round_rect(slide, x, 1.8, 2.15, 3.65, "FFFDF8", line="D8DED9")
        deck.text(slide, x + 0.22, 2.08, 1.7, 0.25, when, 8, COLORS["green"], bold=True)
        deck.text(slide, x + 0.22, 2.72, 1.75, 0.7, heading, 15, COLORS["ink"], bold=True)
        deck.text(slide, x + 0.22, 3.72, 1.75, 0.9, body, 9.2, COLORS["muted"])
        if index < 4:
            deck.round_rect(slide, x + 2.18, 3.35, 0.28, 0.28, COLORS["lime"], shape_type=MSO_AUTO_SHAPE_TYPE.OVAL)
    deck.round_rect(slide, 0.55, 5.9, 12.0, 0.58, "18231F")
    deck.text(
        slide, 0.75, 6.07, 11.6, 0.25,
        "验证顺序：合法取得数据 → 付费试点 → 实施标准化 → 学生持续使用 → 学校续费",
        10.5, COLORS["paper"], bold=True, align=PP_ALIGN.CENTER,
    )

    # 11 信任边界
    slide = deck.add_base("10 / TRUST", 11)
    deck.title(slide, "低碳服务必须建立在可信边界上")
    principles = [
        ("最小数据", "仅处理宿舍、时间与电量等必要数据"),
        ("分级授权", "学生只看本宿舍，管理端按职责访问"),
        ("不做推断", "不判断人员在寝，不识别具体电器"),
        ("默认匿名", "排行按改善评价，可退出、可申诉"),
        ("人工复核", "异常只是线索，不直接用于纪律处分"),
        ("可审计删除", "访问留痕，明确保存期限与删除机制"),
    ]
    for index, (heading, body) in enumerate(principles):
        x = 0.55 + (index % 3) * 4.05
        y = 1.55 + (index // 3) * 2.22
        deck.card(slide, x, y, 3.7, 1.88, f"0{index + 1}", heading, body, accent="coral" if index in {2, 4} else "lime")
    deck.text(
        slide, 0.55, 6.25, 12.0, 0.35,
        "让绿色校园从一次性宣传，走向学生可参与、学校可反馈、效果可评估的日常实践。",
        13, COLORS["green"], bold=True, align=PP_ALIGN.CENTER,
    )

    # 12 下一步
    slide = deck.add_base("11 / NEXT STEP", 12, dark=True)
    deck.title(slide, "下一步：在一栋宿舍楼里，把假设变成证据", dark=True)
    deck.text(slide, 0.55, 1.72, 6.3, 1.5, "我们已经完成\n产品闭环设计与仿真 MVP。", 27, COLORS["paper"], bold=True)
    deck.text(
        slide, 0.55, 3.62, 6.0, 1.2,
        "现在需要的是校方授权的数据样例、\n明确的业务负责人和一个小范围试点。",
        14, "BAC6C0",
    )
    asks = [
        ("01", "脱敏数据样例", "验证字段、频率与质量"),
        ("02", "单楼试点场景", "验证学生参与和事件质量"),
        ("03", "跨部门协同", "后勤 × 学工 × 信息化"),
    ]
    for index, (number, heading, body) in enumerate(asks):
        y = 1.55 + index * 1.55
        deck.round_rect(slide, 7.15, y, 5.4, 1.22, "24322D", line="3B4A44")
        deck.text(slide, 7.45, y + 0.25, 0.6, 0.35, number, 10, COLORS["lime"], bold=True)
        deck.text(slide, 8.25, y + 0.2, 3.0, 0.4, heading, 14, COLORS["paper"], bold=True)
        deck.text(slide, 8.25, y + 0.68, 4.0, 0.3, body, 9, "BAC6C0")
    deck.text(
        slide, 0.55, 6.35, 12.0, 0.45,
        "青能管家｜让用能看得懂，让低碳有反馈。",
        16, COLORS["lime"], bold=True, align=PP_ALIGN.CENTER,
    )

    deck.save(output_path)


# ---------------------------------------------------------------- 交付说明与校验

def create_source_manifest() -> None:
    manifest = MATERIALS / "青能管家_交付文件说明.txt"
    manifest.write_text(
        "\n".join(
            [
                "青能管家交付文件说明",
                "",
                "1. 商业计划书 DOCX/PDF：由同一 Markdown 源稿（青能管家_商业计划书.md）生成，内容一致。",
                "2. 路演 PPT（PPTX）：16:9，共12页；页数为内部优化目标，不是通知的硬性限制。",
                "3. 项目主题图：PNG 为设计源文件；申报系统上传请使用 JPEG 或 PDF（通知要求格式，≤50MB）。",
                "4. 三年财务与市场测算 XLSX：全部为模型测算，非已实现业绩。",
                "5. 所有产品页面数据均为原型仿真数据；市场与财务数字为公开资料及明确假设下的测算。",
                "6. 提交前需补齐：团队成员、指导教师、学校信息，并完成签字盖章；",
                "   官网报名截止 2026-08-20，推荐单位报送盖章材料截止 2026-08-25。",
                "7. 计划书封面、章节横幅与项目主题图均为 AI 生成底图（assets/generated/covers/）"
                "+ 程序叠字合成，可由 build_exports.py 复现。",
                "",
                f"生成日期：{date.today().isoformat()}",
            ]
        ),
        encoding="utf-8",
    )


def validate_outputs(paths: Iterable[Path]) -> list[str]:
    problems: list[str] = []
    for path in paths:
        if not path.exists():
            problems.append(f"缺少输出：{path.name}")
            continue
        if path.stat().st_size == 0:
            problems.append(f"输出为空：{path.name}")
            continue
        suffix = path.suffix.lower()
        if suffix in {".docx", ".pptx", ".xlsx"} and not zipfile.is_zipfile(path):
            problems.append(f"无效 Office 容器：{path.name}")
        if suffix == ".pdf" and path.read_bytes()[:5] != b"%PDF-":
            problems.append(f"无效 PDF：{path.name}")
    return problems


def main() -> int:
    ensure_dirs()

    plan_md = MATERIALS / "青能管家_商业计划书.md"
    if not plan_md.exists():
        raise FileNotFoundError(f"缺少 Markdown 源稿：{plan_md}")
    content = plan_md.read_text(encoding="utf-8")
    if "\ufffd" in content or "???" in content:
        raise ValueError("商业计划书 Markdown 疑似编码损坏，停止导出")

    render_svgs()
    cover_png = compose_plan_cover()
    banner_paths = compose_divider_strips()
    print(f"[完成] 封面成图：{cover_png.name}；分隔横幅 ×{len(banner_paths)}")

    theme_png, theme_jpg, theme_pdf = create_theme_images()
    print(f"[完成] 主题图：{theme_png.name} / {theme_jpg.name} / {theme_pdf.name}")

    docx_path = MATERIALS / "青能管家_商业计划书.docx"
    markdown_to_docx(plan_md, docx_path, cover_png, banner_paths)
    print(f"[完成] {docx_path.name}")

    pdf_path = MATERIALS / "青能管家_商业计划书.pdf"
    markdown_to_pdf(plan_md, pdf_path, cover_png, banner_paths)
    print(f"[完成] {pdf_path.name}")

    pptx_path = MATERIALS / "青能管家_创青春路演PPT.pptx"
    create_pptx(pptx_path, theme_png)
    print(f"[完成] {pptx_path.name}")

    create_source_manifest()
    print("[完成] 青能管家_交付文件说明.txt")

    problems = validate_outputs([theme_png, theme_jpg, theme_pdf, docx_path, pdf_path, pptx_path])
    if problems:
        for item in problems:
            print(f"[错误] {item}")
        return 1

    for path in [docx_path, pdf_path, pptx_path, theme_png, theme_jpg, theme_pdf]:
        size_mb = path.stat().st_size / (1024 * 1024)
        print(f"[校验通过] {path.name}：{size_mb:.2f} MB")
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
