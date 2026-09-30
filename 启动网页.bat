@echo off
chcp 65001 >nul
cd /d "%~dp0"

if not exist "node_modules" (
  echo 首次运行，正在安装项目依赖...
  call npm install
  if errorlevel 1 (
    echo.
    echo 依赖安装失败，请检查网络后重试。
    pause
    exit /b 1
  )
)

echo 正在启动 GridTogether...
start "GridTogether 本地服务" cmd /k "cd /d ""%~dp0"" && npm run dev"
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:5173/"

echo 页面已打开。使用期间请不要关闭“GridTogether 本地服务”窗口。
timeout /t 4 /nobreak >nul
