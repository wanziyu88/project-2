@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist node_modules\vite\bin\vite.js (
  echo 请先安装项目依赖。
  call npm install
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
echo 海岛预览地址：http://127.0.0.1:5174/island-preview.html
echo 使用期间请保持此窗口开启。
node node_modules\vite\bin\vite.js --config vite.island.config.ts --open /island-preview.html
pause
