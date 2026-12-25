@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Panel GitHub gonderimi
set "REPO=https://github.com/masalllardiyari-dev/kisisel-panel.git"
set "WORK=%TEMP%\kisisel-panel-gonderim"
where git >nul 2>nul
if errorlevel 1 goto nogit

if exist "%WORK%" rmdir /s /q "%WORK%"
echo Depo aliniyor. GitHub girisi istenirse tarayicida onaylayin...
git clone "%REPO%" "%WORK%"
if errorlevel 1 goto fail
git -C "%WORK%" rev-parse -q --verify refs/remotes/origin/main >nul 2>nul
if errorlevel 1 goto newrepo
git -C "%WORK%" checkout -q -B main origin/main
if errorlevel 1 goto fail
goto copy
:newrepo
git -C "%WORK%" symbolic-ref HEAD refs/heads/main
:copy
robocopy "%CD%" "%WORK%" /MIR /XD .git node_modules .node .wrangler /XF wrangler.yayin.json .yayin-sonuc.ndjson temel-surum.txt /NFL /NDL /NJH /NJS /NP >nul
if errorlevel 8 goto fail
git -C "%WORK%" add -A
git -C "%WORK%" diff --cached --quiet
if not errorlevel 1 goto same
if not exist "%CD%\temel-surum.txt" goto commit
set /p BASE=<"%CD%\temel-surum.txt"
git -C "%WORK%" rev-parse HEAD > "%WORK%.head"
set /p HEADNOW=<"%WORK%.head"
del "%WORK%.head"
if not "%BASE%"=="%HEADNOW%" goto newer
:commit
git -C "%WORK%" -c user.name="masalllardiyari-dev" -c user.email="masalllardiyari-dev@users.noreply.github.com" commit -q -m "Panel guncellemesi"
if errorlevel 1 goto fail
git -C "%WORK%" push origin main
if errorlevel 1 goto fail
echo.
echo TAMAM: Kod GitHub'a gonderildi.
goto end

:same
echo Gonderilecek degisiklik yok, GitHub zaten guncel.
goto end

:newer
echo DUR: GitHub'daki kod bu paketten sonra baska bir yerden degistirilmis.
echo Uzerine yazmamak icin gonderilmedi. Claude'a "GitHub'daki guncel hali al" deyin.
goto end

:nogit
echo Git bulunamadi. https://git-scm.com/download/win adresinden kurup bu dosyayi yeniden calistirin.
start "" https://git-scm.com/download/win
goto end

:fail
echo.
echo HATA: Gonderim tamamlanamadi. Yukaridaki yaziyi Claude ile paylasin.

:end
if exist "%WORK%" rmdir /s /q "%WORK%"
pause
