@echo off
setlocal
title 青能管家 · 移动端（Expo）
set "MOBILEDIR=%~dp0..\prototype\apps\mobile"

echo ================================================
echo    青能管家 · 移动端演示（Expo）
echo ================================================
echo.
echo 使用方法：
echo    1. 手机安装 Expo Go 应用（各大应用商店搜索 Expo Go）；
echo    2. 手机和本电脑连接同一个 Wi-Fi；
echo    3. 等下方出现二维码后，用 Expo Go 扫码即可在手机上打开演示。
echo.
echo 注意：首次启动如出现 Windows 防火墙提示，请勾选并点击“允许访问”，
echo       否则手机将无法连接本电脑。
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

if not exist "%MOBILEDIR%\package.json" (
    echo [错误] 未找到移动端目录：
    echo    %MOBILEDIR%
    echo 请把“启动脚本”文件夹放回项目根目录后再运行。
    echo.
    pause
    exit /b 1
)

cd /d "%MOBILEDIR%"

echo [信息] 正在启动 Expo 开发服务，本机约需 10—40 秒，请稍候……
echo [信息] 停止服务：在本窗口按 Ctrl+C，或运行“停止全部服务.bat”。
echo ------------------------------------------------
call npx expo start
echo.
echo [信息] 移动端服务已停止（上方为运行日志）。
pause
endlocal
