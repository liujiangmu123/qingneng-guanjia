@echo off
setlocal
title 青能管家演示 · 停止全部服务

echo ================================================
echo    青能管家 · 停止全部服务
echo    将结束本项目启动的 node 服务进程，并检查端口
echo    4173（网站）/ 3000（API）/ 8081（移动端）。
echo ================================================
echo.

powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='SilentlyContinue'; Write-Host ' [1/3] 结束本项目的 node 服务进程...'; $targets=@(Get-CimInstance Win32_Process | Where-Object { $_.Name -like '*node*' -and $_.CommandLine -match '青能管家_2026创青春' -and $_.CommandLine -match 'vite|tsx|expo|npm|metro' }); if($targets.Count -eq 0){ Write-Host '       没有发现在运行的项目服务进程' } else { foreach($t in $targets){ $tid=$t.ProcessId; $null=(taskkill /PID $tid /T /F 2>&1); Write-Host ('       已结束 node 进程 PID=' + $tid) } }; Write-Host ' [2/3] 检查端口 4173 / 3000 / 8081 的占用...'; $ports=4173,3000,8081; foreach($p in $ports){ $conns=@(Get-NetTCPConnection -State Listen -LocalPort $p); if($conns.Count -eq 0){ Write-Host ('       [' + $p + '] 空闲'); continue }; $procIds=@($conns | Select-Object -ExpandProperty OwningProcess -Unique); foreach($procId in $procIds){ $proc=Get-Process -Id $procId; if($null -eq $proc){ continue }; if($proc.ProcessName -like '*node*'){ $null=(taskkill /PID $procId /T /F 2>&1); Write-Host ('       [' + $p + '] 已结束占用端口的 node 进程 PID=' + $procId) } else { Write-Host ('       [' + $p + '] 占用者是 ' + $proc.ProcessName + '（非 node），为安全起见不处理') } } }; Start-Sleep -Seconds 2; Write-Host ' [3/3] 最终检查：'; foreach($p in $ports){ $left=@(Get-NetTCPConnection -State Listen -LocalPort $p); if($left.Count -eq 0){ Write-Host ('       [' + $p + '] 已释放') } else { Write-Host ('       [' + $p + '] 仍被占用') } }"

rem —— 顺带关闭本套脚本打开的 cmd 服务窗口（仅限 cmd.exe，避免误关其他程序；
rem     Windows 终端下窗口标题不可匹配时此步自动无效，窗口内按任意键关闭即可） ——
taskkill /FI "IMAGENAME eq cmd.exe" /FI "WINDOWTITLE eq 青能管家 · 网站*" /T /F >nul 2>&1
taskkill /FI "IMAGENAME eq cmd.exe" /FI "WINDOWTITLE eq 青能管家 · API*" /T /F >nul 2>&1
taskkill /FI "IMAGENAME eq cmd.exe" /FI "WINDOWTITLE eq 青能管家 · 移动端（Expo）*" /T /F >nul 2>&1

echo.
echo 说明：上方“已释放”表示端口清理完成；“仍被占用”多半是其他非 node
echo       程序占用（脚本为安全起见不会强行结束），请截图联系技术同学。
echo 如仍有黑色服务窗口未关闭，在那些窗口里按任意键即可关闭。
echo.
pause
endlocal
