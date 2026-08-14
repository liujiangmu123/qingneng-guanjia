@echo off
setlocal
title 青能管家演示 · 一键启动

echo ================================================
echo    青能管家 · 一键启动演示（网站 + API）
echo ================================================
echo.

where npm >nul 2>nul
if errorlevel 1 (
    echo [错误] 本机未检测到 Node.js / npm。
    echo 请先安装 Node.js LTS 版本：https://nodejs.org
    echo 安装完成后重新双击本脚本。
    echo.
    pause
    exit /b 1
)

echo [信息] 正在打开“青能管家 · API”服务窗口……
start "" "%~dp0启动API.bat"

rem —— 稍等两秒再启动网站，避免同时冷启动造成卡顿 ——
ping -n 3 127.0.0.1 >nul

echo [信息] 正在打开“青能管家 · 网站”服务窗口……
start "" "%~dp0启动网站.bat"

echo.
echo 已同时启动两个服务窗口，就绪后浏览器会自动打开两个页面：
echo    · 演示网站：http://127.0.0.1:4173/
echo    · 接口文档：http://127.0.0.1:3000/docs
echo.
echo 本机启动较慢，浏览器约在 5—30 秒后自动弹出，请耐心等待。
echo 两个黑色服务窗口是网站和 API 的运行日志，演示期间请不要关闭。
echo 演示结束后，双击“停止全部服务.bat”统一清理。
echo.
echo 本窗口现在可以关闭（按任意键关闭，不影响已启动的服务）……
pause >nul
endlocal
