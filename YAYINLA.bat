@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Panel yayinlama
set NODE_USE_SYSTEM_CA=1
set "NODE_EXE=node"
where node >nul 2>nul
if errorlevel 1 goto nonode

node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||(a===22&&b>=19)?0:1)"
if not errorlevel 1 goto install

set "NODE_EXE=%~dp0.node\node_modules\node-win-x64\bin\node.exe"
if exist "%NODE_EXE%" goto install
echo Bilgisayardaki Node.js surumu eski. Uygun surum yalnizca bu klasore indiriliyor...
if not exist ".node" mkdir ".node"
call npm install --prefix "%~dp0.node" --no-save --no-fund --no-audit node-win-x64@22.24.0
if not exist "%NODE_EXE%" goto oldnode

:install
echo Gerekli arac hazirlaniyor, ilk seferde birkac dakika surebilir...
call npm install --no-fund --no-audit --loglevel=error
if errorlevel 1 goto neterr
"%NODE_EXE%" yayinla.mjs
goto end

:nonode
echo Node.js bulunamadi. https://nodejs.org adresinden LTS surumunu kurup bu dosyayi yeniden calistirin.
start "" https://nodejs.org
goto end

:oldnode
echo Uygun surum indirilemedi. https://nodejs.org adresinden guncel LTS surumunu kurup yeniden deneyin.
start "" https://nodejs.org
goto end

:neterr
echo Indirme basarisiz oldu. Internet baglantinizi kontrol edin.

:end
pause
