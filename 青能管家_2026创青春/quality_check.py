"""青能管家交付质量检查。

用法：python quality_check.py
退出码：0 = 无错误（可能有需人工复核的警告）；1 = 存在错误。
"""

from __future__ import annotations

import json
import re
import sys
import zipfile
from pathlib import Path
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parent

REQUIRED_TEXT = [
    "00_最终成果索引.md",
    "01_比赛要求核对表.md",
    "02_项目完整策划方案.md",
    "03_公开资料与市场依据.md",
    "04_产品功能与技术架构.md",
    "05_商业模式与市场测算.md",
    "06_创新与竞品分析.md",
    "07_MVP说明与仿真数据说明.md",
    "申报材料/青能管家_申报系统填写稿.md",
    "申报材料/青能管家_商业计划书.md",
    "申报材料/青能管家_PPT逐页脚本.md",
    "申报材料/青能管家_路演讲稿.md",
    "申报材料/青能管家_评委问答库.md",
    "补充材料/青能管家_MVP演示手册.md",
    "补充材料/青能管家_技术白皮书.md",
    "补充材料/青能管家_数据与隐私影响评估.md",
    "补充材料/青能管家_用户访谈与试点问卷模板.md",
    "补充材料/青能管家_证据附件索引模板.md",
    "补充材料/青能管家_试点实施方案.md",
    "prototype/README.md",
    "figures/README.md",
    "prototype/apps/api/README.md",
    "prototype/apps/web/README.md",
    "启动脚本/README.md",
    "assets/generated/prompt-pack.md",
    "assets/generated/covers/README.md",
]

REQUIRED_BINARY = [
    "申报材料/青能管家_商业计划书.docx",
    "申报材料/青能管家_商业计划书.pdf",
    "申报材料/青能管家_创青春路演PPT.pptx",
    "申报材料/青能管家_创青春路演PPT_图像版.pptx",
    "申报材料/青能管家_项目主题图.png",
    "申报材料/青能管家_项目主题图.jpg",
    "申报材料/青能管家_项目主题图.pdf",
    "申报材料/青能管家_三年财务与市场测算.xlsx",
]

REQUIRED_FIGURES = [
    "brand-mark.svg",
    "logo-lockup.svg",
    "hero-illustration.svg",
    "product-architecture.svg",
    "behavior-loop.svg",
    "user-flow.svg",
    "competitive-positioning.svg",
    "market-funnel.svg",
    "privacy-by-design.svg",
    "simulation-scenarios.svg",
    "business-model.svg",
]

# draw.io 明文 XML 源文件（与 SVG 同名，位于 figures/drawio/）
REQUIRED_DRAWIO = [
    "brand-mark.drawio",
    "logo-lockup.drawio",
    "hero-illustration.drawio",
    "product-architecture.drawio",
    "behavior-loop.drawio",
    "user-flow.drawio",
    "competitive-positioning.drawio",
    "market-funnel.drawio",
    "privacy-by-design.drawio",
    "simulation-scenarios.drawio",
    "business-model.drawio",
]

# 演示启动脚本：.bat 为面向中文 Windows 控制台的有意 GBK 编码，只检查存在与非空
REQUIRED_LAUNCHER_SCRIPTS = [
    "一键启动演示.bat",
    "启动网站.bat",
    "启动API.bat",
    "启动移动端.bat",
    "停止全部服务.bat",
]

# Web 端源码必须出现的关键词（品牌、诚实标注、复核边界、业务范围）
REQUIRED_WEB_PHRASES = ["青能管家", "原型仿真", "人工复核", "宿舍"]

# 高风险表述：出现即警告，需人工确认上下文没有夸大或造假
FORBIDDEN_CLAIMS = [
    "已接入本校",
    "已真实试点",
    "已完成试点",
    "已签约客户",
    "已获得投资",
    "已取得营业收入",
    "已投入使用",
    "杜绝安全事故",
    "杜绝火灾",
    "防止火灾",
    "替代漏电保护器",
]

# 过期口径：出现即警告（正文应统一为 2,952 所 / 19 校 / 200 万 / 0.4471）
STALE_PATTERNS = [
    "2,919",
    "2919所",
    "485万",
    "485 万",
    "25所学校",
    "0.5703",
    "常态学习周",
    "寒潮早自习",
    "考试周晚间",
    "社团活动日",
    "传感器异常场景",
    "峰值过载",
    "待机偷跑",
    "周末离寝",
]

SKIP_DIR_NAMES = {"node_modules", "dist", ".git", ".expo", ".expo-build-check", ".expo-build-check-ios", "rendered"}

TEXT_SUFFIXES = {".md", ".txt", ".json", ".ts", ".tsx", ".py", ".svg", ".html", ".css"}


def relative(path: Path) -> str:
    return path.relative_to(ROOT).as_posix()


def read_utf8(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def validate_text_file(path: Path, errors: list[str], warnings: list[str]) -> None:
    try:
        content = read_utf8(path)
    except UnicodeDecodeError as exc:
        errors.append(f"{relative(path)} 不是 UTF-8：{exc}")
        return

    if "\ufffd" in content:
        errors.append(f"{relative(path)} 含 Unicode 替换字符，疑似编码损坏")
    if "???" in content:
        errors.append(f"{relative(path)} 含连续问号，疑似中文写入丢失")
    if path.suffix.lower() == ".md" and len(content.strip()) < 200:
        warnings.append(f"{relative(path)} 内容过短（少于 200 字符）")

    for claim in FORBIDDEN_CLAIMS:
        if claim in content:
            warnings.append(f"{relative(path)} 含高风险表述「{claim}」，需人工核对上下文")
    for stale in STALE_PATTERNS:
        if stale in content:
            warnings.append(f"{relative(path)} 含疑似过期口径「{stale}」，需人工核对")


def validate_svg(path: Path, errors: list[str]) -> None:
    try:
        content = read_utf8(path)
        ElementTree.fromstring(content)
    except (UnicodeDecodeError, ElementTree.ParseError) as exc:
        errors.append(f"{relative(path)} SVG 无法解析：{exc}")
        return

    if "\ufffd" in content or "???" in content:
        errors.append(f"{relative(path)} SVG 文本疑似编码损坏")
    if "<title" not in content or "<desc" not in content:
        errors.append(f"{relative(path)} 缺少可访问性 title/desc")
    # 外链检查：忽略 xmlns 命名空间声明，只拦截真正的外部资源引用
    if re.search(r"""(?:xlink:href|href|src)\s*=\s*["']https?://""", content):
        errors.append(f"{relative(path)} 引用外部资源，不是自包含 SVG")


def validate_drawio(path: Path, errors: list[str]) -> None:
    try:
        content = read_utf8(path)
    except UnicodeDecodeError as exc:
        errors.append(f"{relative(path)} 不是 UTF-8：{exc}")
        return

    if "\ufffd" in content or "???" in content:
        errors.append(f"{relative(path)} drawio 文本疑似编码损坏")
    try:
        root = ElementTree.fromstring(content)
    except ElementTree.ParseError as exc:
        errors.append(f"{relative(path)} drawio XML 无法解析：{exc}")
        return
    if root.tag != "mxfile":
        errors.append(f"{relative(path)} 根元素不是 mxfile（实际为 {root.tag}），不是 draw.io 源文件")


def validate_zip_container(path: Path, errors: list[str]) -> None:
    if not zipfile.is_zipfile(path):
        errors.append(f"{relative(path)} 不是有效的 Office ZIP 容器")
        return
    try:
        with zipfile.ZipFile(path) as archive:
            bad_member = archive.testzip()
            if bad_member:
                errors.append(f"{relative(path)} 内部文件损坏：{bad_member}")
    except zipfile.BadZipFile as exc:
        errors.append(f"{relative(path)} 无法打开：{exc}")


def validate_pdf(path: Path, errors: list[str]) -> None:
    header = path.read_bytes()[:5]
    if header != b"%PDF-":
        errors.append(f"{relative(path)} 不是有效的 PDF 文件")


def iter_source_files() -> list[Path]:
    """遍历需要做编码体检的全部文本文件（跳过依赖与产物目录）。"""
    results: list[Path] = []
    for path in ROOT.rglob("*"):
        if path.is_dir():
            continue
        if any(part in SKIP_DIR_NAMES for part in path.parts):
            continue
        if "package-lock" in path.name or path.name == "pnpm-lock.yaml":
            continue
        # 启动脚本/*.bat 为面向中文 Windows 控制台的有意 GBK 编码，明确排除在 UTF-8 体检之外
        if path.suffix.lower() == ".bat":
            continue
        if path.suffix.lower() in TEXT_SUFFIXES:
            results.append(path)
    return results


def main() -> int:
    errors: list[str] = []
    warnings: list[str] = []

    # 1. 事实源可解析
    facts_path = ROOT / "project-facts.json"
    try:
        json.loads(read_utf8(facts_path))
    except (FileNotFoundError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        errors.append(f"project-facts.json 无法解析：{exc}")

    # 2. 必需文本存在且健康
    for item in REQUIRED_TEXT:
        path = ROOT / item
        if not path.exists():
            errors.append(f"缺少必需文本：{item}")
            continue
        validate_text_file(path, errors, warnings)

    # 3. 必需成品存在且容器有效
    for item in REQUIRED_BINARY:
        path = ROOT / item
        if not path.exists():
            errors.append(f"缺少必需成品：{item}")
            continue
        if path.stat().st_size == 0:
            errors.append(f"{item} 是空文件")
            continue
        suffix = path.suffix.lower()
        if suffix in {".docx", ".pptx", ".xlsx"}:
            validate_zip_container(path, errors)
        elif suffix == ".pdf":
            validate_pdf(path, errors)

    # 4. 图表（SVG 成品 + draw.io 明文 XML 源文件）
    figures_dir = ROOT / "figures"
    for name in REQUIRED_FIGURES:
        path = figures_dir / name
        if not path.exists():
            errors.append(f"缺少图表：figures/{name}")
            continue
        validate_svg(path, errors)

    drawio_dir = figures_dir / "drawio"
    for name in REQUIRED_DRAWIO:
        path = drawio_dir / name
        if not path.exists():
            errors.append(f"缺少图源：figures/drawio/{name}")
            continue
        validate_drawio(path, errors)

    # 5. 演示启动脚本：只检查存在与非空（GBK 编码不参与 UTF-8 体检）
    for name in REQUIRED_LAUNCHER_SCRIPTS:
        path = ROOT / "启动脚本" / name
        if not path.exists():
            errors.append(f"缺少启动脚本：启动脚本/{name}")
        elif path.stat().st_size == 0:
            errors.append(f"启动脚本/{name} 是空文件")

    # 6. Web 端关键内容（src 已模块化，聚合全部 TS/TSX 源码后检查关键词）
    web_src_dir = ROOT / "prototype/apps/web/src"
    for entry in ["App.tsx", "main.tsx", "data/index.ts"]:
        if not (web_src_dir / entry).exists():
            errors.append(f"缺少 Web 源文件：prototype/apps/web/src/{entry}")
    web_content = ""
    if web_src_dir.exists():
        for source in sorted(web_src_dir.rglob("*")):
            if source.suffix.lower() not in {".ts", ".tsx"}:
                continue
            try:
                web_content += read_utf8(source)
            except UnicodeDecodeError as exc:
                errors.append(f"{relative(source)} 不是 UTF-8：{exc}")
    else:
        errors.append("缺少 Web 源码目录：prototype/apps/web/src")
    for phrase in REQUIRED_WEB_PHRASES:
        if web_content and phrase not in web_content:
            errors.append(f"Web 端缺少关键内容：{phrase}")

    # 7. 移动端与 API 存在性（移动端已模块化：App.tsx 为入口，src/ 为实现）
    mobile_app = ROOT / "prototype/apps/mobile/App.tsx"
    mobile_src_dir = ROOT / "prototype/apps/mobile/src"
    if not mobile_app.exists():
        errors.append("缺少移动端 App.tsx")
    else:
        validate_text_file(mobile_app, errors, warnings)
    mobile_sources = [mobile_app] if mobile_app.exists() else []
    if mobile_src_dir.exists():
        mobile_sources += sorted(
            path for path in mobile_src_dir.rglob("*") if path.suffix.lower() in {".ts", ".tsx"}
        )
    else:
        errors.append("缺少移动端源码目录：prototype/apps/mobile/src")
    mobile_content = ""
    for source in mobile_sources:
        try:
            mobile_content += read_utf8(source)
        except UnicodeDecodeError:
            pass  # 编码问题由全仓库文本体检统一报告
    if mobile_sources and "仿真" not in mobile_content:
        errors.append("移动端缺少“仿真”数据标注")

    if not (ROOT / "prototype/apps/api/package.json").exists():
        errors.append("缺少 API package.json")
    if not (ROOT / "prototype/apps/api/src/simulation.ts").exists():
        errors.append("缺少 API simulation.ts")

    # 8. 全仓库文本编码体检
    for path in iter_source_files():
        try:
            content = path.read_bytes().decode("utf-8")
        except UnicodeDecodeError:
            errors.append(f"{relative(path)} 不是 UTF-8")
            continue
        if "\ufffd" in content:
            errors.append(f"{relative(path)} 含替换字符 \\ufffd")

    print("=" * 56)
    print("青能管家交付质量检查")
    print(f"错误：{len(errors)}；警告：{len(warnings)}")
    print("=" * 56)
    for message in errors:
        print(f"[错误] {message}")
    for message in warnings:
        print(f"[警告] {message}")
    if not errors and not warnings:
        print("全部检查通过。")

    return 1 if errors else 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
