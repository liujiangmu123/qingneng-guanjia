@echo off
setlocal
title 青能管家 · 网站
set "WEBDIR=%~dp0..\prototype\apps\web"
set "URL=http://127.0.0.1:4173/"

echo ================================================
echo    青能管家 · 网站演示（高校宿舍低碳生活服务平台）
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

if not exist "%WEBDIR%\package.json" (
    echo [错误] 未找到网站目录：
    echo    %WEBDIR%
    echo 请把“启动脚本”文件夹放回项目根目录后再运行。
    echo.
    pause
    exit /b 1
)

cd /d "%WEBDIR%"

powershell -NoProfile -Command "exit (@(Get-NetTCPConnection -State Listen -LocalPort 4173 -ErrorAction SilentlyContinue).Count)"
if errorlevel 1 (
    echo [提示] 端口 4173 已被占用，网站可能已经在运行，现在直接打开浏览器。
    echo [提示] 如页面打不开或内容不对，请先运行“停止全部服务.bat”，再重新双击本脚本。
    start "" "%URL%"
    echo.
    pause
    exit /b 0
)

if not exist "dist\index.html" (
    echo [提示] 未找到已构建的网站文件，开始自动构建，约需 1—3 分钟，请勿关闭窗口……
    call npm run build
    if errorlevel 1 (
        echo.
        echo [错误] 网站构建失败，请截图本窗口内容并联系技术同学。
        echo.
        pause
        exit /b 1
    )
    echo [提示] 构建完成。
)

rem —— 后台等待网站就绪后自动打开浏览器 ——
start "" /min powershell -NoProfile -ExecutionPolicy Bypass -Command "$u='http://127.0.0.1:4173/'; for($i=0;$i -lt 120;$i++){ try{ $null=Invoke-WebRequest -UseBasicParsing -TimeoutSec 3 -Uri $u; Start-Process $u; break } catch { Start-Sleep -Seconds 1 } }"

echo [信息] 正在启动网站服务，本机约需 5—30 秒，就绪后会自动打开浏览器。
echo [信息] 网站地址：http://127.0.0.1:4173/
echo [信息] 如浏览器未自动打开，请手动在浏览器地址栏输入上面的地址。
echo [信息] 演示期间请保持本窗口开启；结束时运行“停止全部服务.bat”即可。
echo ------------------------------------------------
call npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
echo.
echo [信息] 网站服务已停止（上方为运行日志）。
pause
endlocal
