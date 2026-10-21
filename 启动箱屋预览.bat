@echo off
chcp 65001 >nul
cd /d "%~dp0"
title GridTogether 箱屋预览
where node >nul 2>nul
if errorlevel 1 (
  echo 未找到 Node.js，请先安装 Node.js 后重新打开。
  pause
  exit /b 1
)
if not exist "node_modules\vite\bin\vite.js" (
  echo 尚未安装项目依赖，请先在本文件夹运行 npm install。
  pause
  exit /b 1
)
echo 箱屋预览地址：http://127.0.0.1:5176/boxhouse-preview.html
echo 请在使用期间保持此窗口开启。
echo 如果提示端口已被占用，请先尝试打开上面的地址。
node node_modules/vite/bin/vite.js --config vite.boxhouse.config.ts
pause
