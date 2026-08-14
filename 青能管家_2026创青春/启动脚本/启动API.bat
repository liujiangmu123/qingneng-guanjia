@echo off
setlocal
title 青能管家 · API
set "APIDIR=%~dp0..\prototype\apps\api"
set "DOCSURL=http://127.0.0.1:3000/docs"

echo ================================================
echo    青能管家 · 仿真 API 服务（含 Swagger 接口文档）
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

if not exist "%APIDIR%\package.json" (
    echo [错误] 未找到 API 目录：
    echo    %APIDIR%
    echo 请把“启动脚本”文件夹放回项目根目录后再运行。
    echo.
    pause
    exit /b 1
)

cd /d "%APIDIR%"

powershell -NoProfile -Command "exit (@(Get-NetTCPConnection -State Listen -LocalPort 3000 -ErrorAction SilentlyContinue).Count)"
if errorlevel 1 (
    echo [提示] 端口 3000 已被占用，API 可能已经在运行，现在直接打开接口文档。
    echo [提示] 如页面打不开，请先运行“停止全部服务.bat”，再重新双击本脚本。
    start "" "%DOCSURL%"
    echo.
    pause
    exit /b 0
)

rem —— 仅监听本机地址，避免防火墙弹窗；演示不需要其他设备访问 API ——
set "HOST=127.0.0.1"
set "PORT=3000"

rem —— 后台等待 API 就绪后自动打开 Swagger 接口文档 ——
start "" /min powershell -NoProfile -ExecutionPolicy Bypass -Command "$u='http://127.0.0.1:3000/docs'; for($i=0;$i -lt 120;$i++){ try{ $null=Invoke-WebRequest -UseBasicParsing -TimeoutSec 3 -Uri $u; Start-Process $u; break } catch { Start-Sleep -Seconds 1 } }"

echo [信息] 正在启动 API 服务，本机约需 5—20 秒，就绪后会自动打开接口文档页面。
echo [信息] 接口文档地址：http://127.0.0.1:3000/docs
echo [信息] 如浏览器未自动打开，请手动在浏览器地址栏输入上面的地址。
echo [信息] 演示期间请保持本窗口开启；结束时运行“停止全部服务.bat”即可。
echo ------------------------------------------------
call npm run dev
echo.
echo [信息] API 服务已停止（上方为运行日志）。
pause
endlocal
