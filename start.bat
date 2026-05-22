@echo off
chcp 65001 >nul
title HTML to QR — Local Server

echo.
echo  ╔══════════════════════════════════════╗
echo  ║       HTML to QR — Khoi dong        ║
echo  ╚══════════════════════════════════════╝
echo.

:: Check if Node.js is installed
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo  [!] Khong tim thay Node.js!
    echo.
    echo  --- Thu cach 2: Python ---
    where python >nul 2>&1
    if %errorlevel% neq 0 (
        echo  [!] Khong tim thay Python!
        echo.
        echo  Hay cai Node.js tai: https://nodejs.org
        echo  Hoac Python tai:     https://python.org
        echo.
        pause
        exit /b 1
    )
    echo  Dang chay bang Python...
    echo  Mo trinh duyet va vao: http://localhost:3000
    echo.
    python -m http.server 3000
    goto :eof
)

echo  Dang khoi dong server...
node server.js

if %errorlevel% neq 0 (
    echo.
    echo  [!] Co loi xay ra. Thu cach 2: Python...
    python -m http.server 3000 2>nul || python3 -m http.server 3000
)

pause
