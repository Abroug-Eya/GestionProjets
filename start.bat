@echo off
setlocal EnableExtensions EnableDelayedExpansion
pushd "%~dp0"
title Gestion de Projets - Local Host Launcher

echo ============================================================================
echo   GESTION DE PROJETS - LOCAL HOST LAUNCHER
echo ============================================================================
echo.

set "ROOT_DIR=%CD%"
if "%ROOT_DIR:~-1%"=="\" set "ROOT_DIR=%ROOT_DIR:~0,-1%"

set "BACKEND_PORT=3000"
set "FRONTEND_PORT=5173"
set "DB_PORT=5432"
set "AI_PORT=8000"
set "OLLAMA_PORT=11434"

set "PG_RUNNING=0"
set "PG_SVC="
set "AI_READY=0"
set "BACKEND_OK=0"
set "FRONTEND_OK=0"

:: 1. Verify Node.js, env file, and dependencies
where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js not found. Install Node.js 18+ ^(https://nodejs.org^) and see HOW_TO_SETUP.md.
    goto fail_exit
)

if not exist "backend\.env" (
    echo [ERROR] backend\.env is missing. Create it following HOW_TO_SETUP.md ^(Step 2^).
    goto fail_exit
)

if not exist "backend\node_modules\express" (
    echo [INFO] Installing backend dependencies...
    pushd "%ROOT_DIR%\backend"
    call cmd /c npm install
    set "NPM_ERR=!ERRORLEVEL!"
    popd
    if !NPM_ERR! NEQ 0 (
        echo [ERROR] Failed to install backend dependencies. Run "npm install" in backend\.
        goto fail_exit
    )
)

if not exist "frontend\node_modules\vite\bin\vite.js" (
    echo [INFO] Installing frontend dependencies...
    pushd "%ROOT_DIR%\frontend"
    call cmd /c npm install
    set "NPM_ERR=!ERRORLEVEL!"
    popd
    if !NPM_ERR! NEQ 0 (
        echo [ERROR] Failed to install frontend dependencies. Run "npm install" in frontend\.
        goto fail_exit
    )
)

:: Read custom PORT / DB_PORT from backend\.env if configured
for /f "usebackq tokens=1,2 delims==" %%A in (`node -e "const fs=require('fs');const t=fs.readFileSync('backend/.env','utf8');for(const l of t.split(/\r?\n/)){const m=l.match(/^\s*(PORT|DB_PORT)\s*=\s*(\d+)\s*$/);if(m)console.log(m[1]+'='+m[2]);}" 2^>nul`) do (
    if "%%A"=="PORT" set "BACKEND_PORT=%%B"
    if "%%A"=="DB_PORT" set "DB_PORT=%%B"
)

:: 2. Ensure PostgreSQL is running
call :check_port %DB_PORT%
if %ERRORLEVEL%==0 (
    set "PG_RUNNING=1"
    echo [OK] PostgreSQL is running on port %DB_PORT%.
) else (
    echo [INFO] PostgreSQL not listening on port %DB_PORT%. Attempting to start...
    for /f "tokens=1,* delims=:" %%a in ('sc query state^= all 2^>nul ^| findstr /I "SERVICE_NAME:.*postgres"') do (
        for /f "tokens=* delims= " %%t in ("%%b") do set "PG_SVC=%%t"
    )
    if defined PG_SVC (
        net start "!PG_SVC!" >nul 2>&1
        if !ERRORLEVEL! NEQ 0 (
            echo [INFO] Could not start Windows service "!PG_SVC!" ^(Administrator rights may be required^).
        ) else (
            timeout /t 2 /nobreak >nul
        )
    ) else if exist "%USERPROFILE%\pgsql\bin\postgres.exe" (
        start "PostgreSQL" /min "%USERPROFILE%\pgsql\bin\postgres.exe" -D "%USERPROFILE%\pgsql\data"
        timeout /t 3 /nobreak >nul
    )
    call :check_port %DB_PORT%
    if !ERRORLEVEL!==0 (
        set "PG_RUNNING=1"
        echo [OK] PostgreSQL started on port %DB_PORT%.
    )
)

if "!PG_RUNNING!"=="0" (
    echo [ERROR] PostgreSQL is not running on port %DB_PORT%.
    echo         Start the PostgreSQL service ^(services.msc^) or run start.bat as Administrator.
    goto fail_exit
)

:: 3. Check optional Ollama
where ollama >nul 2>&1
if %ERRORLEVEL%==0 (
    call :check_port %OLLAMA_PORT%
    if !ERRORLEVEL! NEQ 0 (
        echo [INFO] Starting Ollama in background ^(port %OLLAMA_PORT%^)...
        start "GestionProjets - Ollama (%OLLAMA_PORT%)" /min cmd /c ollama serve
    ) else (
        echo [OK] Ollama is already running on port %OLLAMA_PORT%.
    )
)

:: 4. Check optional Python AI service
if exist "AI\venv\Scripts\python.exe" (
    "AI\venv\Scripts\python.exe" -c "import fastapi,uvicorn,ollama,pandas,sqlalchemy,psycopg2,dotenv,pydantic" >nul 2>&1
    if !ERRORLEVEL!==0 (
        set "AI_READY=1"
    )
)

:: 5. Start Backend API
call :check_port %BACKEND_PORT%
if %ERRORLEVEL% NEQ 0 (
    echo [START] Launching Backend API on http://localhost:%BACKEND_PORT% ...
    start "GestionProjets - Backend (%BACKEND_PORT%)" /D "%ROOT_DIR%\backend" cmd /k node src/server.js
) else (
    echo [OK] Backend API is already running on port %BACKEND_PORT%.
)

:: 6. Start Optional AI Service
if "!AI_READY!"=="1" (
    if not exist "AI\.env" (
        echo [INFO] AI\.env not found - AI service will fall back to CSV demo data.
    )
    call :check_port %AI_PORT%
    if !ERRORLEVEL! NEQ 0 (
        echo [START] Launching AI Service on http://127.0.0.1:%AI_PORT% ...
        start "GestionProjets - AI Service (%AI_PORT%)" /D "%ROOT_DIR%\AI" cmd /k .\venv\Scripts\python.exe -m uvicorn api:app --host 127.0.0.1 --port %AI_PORT%
    ) else (
        echo [OK] AI Service is already running on port %AI_PORT%.
    )
) else (
    echo [INFO] AI\venv not ready - skipping optional AI service ^(main site works normally^).
)

:: 7. Start Frontend Dev Server
call :check_port %FRONTEND_PORT%
if %ERRORLEVEL% NEQ 0 (
    echo [START] Launching Frontend on http://localhost:%FRONTEND_PORT% ...
    start "GestionProjets - Frontend (%FRONTEND_PORT%)" /D "%ROOT_DIR%\frontend" cmd /k node node_modules\vite\bin\vite.js
) else (
    echo [OK] Frontend is already running on port %FRONTEND_PORT%.
)

:: Wait for Backend and Frontend to be ready (up to 15s)
echo [INFO] Waiting for Backend ^(%BACKEND_PORT%^) and Frontend ^(%FRONTEND_PORT%^) to listen...
set "WAIT_COUNT=0"
:wait_servers
if "!BACKEND_OK!"=="0" (
    call :check_port %BACKEND_PORT%
    if !ERRORLEVEL!==0 set "BACKEND_OK=1"
)
if "!FRONTEND_OK!"=="0" (
    call :check_port %FRONTEND_PORT%
    if !ERRORLEVEL!==0 set "FRONTEND_OK=1"
)
if "!BACKEND_OK!"=="1" if "!FRONTEND_OK!"=="1" goto servers_ready
set /a WAIT_COUNT+=1
if !WAIT_COUNT! GEQ 15 goto servers_ready
timeout /t 1 /nobreak >nul
goto wait_servers

:servers_ready
echo.
if "!BACKEND_OK!"=="0" (
    echo [WARNING] Backend did not start listening on port %BACKEND_PORT% within 15s.
    echo           Check the "GestionProjets - Backend (%BACKEND_PORT%)" window for database/env errors.
)
if "!FRONTEND_OK!"=="0" (
    echo [WARNING] Frontend did not start listening on port %FRONTEND_PORT% within 15s.
    echo           Check the "GestionProjets - Frontend (%FRONTEND_PORT%)" window for errors.
)

echo ============================================================================
echo   SITE HOSTED LOCALLY
echo ============================================================================
echo.
echo   Website URL : http://localhost:%FRONTEND_PORT%/
echo   Admin Login : http://localhost:%FRONTEND_PORT%/admin/login
echo   Backend API : http://localhost:%BACKEND_PORT%
if "!AI_READY!"=="1" (
    echo   AI Service  : http://127.0.0.1:%AI_PORT%/docs
)
echo.
echo   Seeded Login Accounts:
echo     Admin           : admin@example.com          / Admin123^^!
echo     Project Manager : chef@example.com           / Chef12345^^!
echo     Employee        : ahmed.trabelsi@example.com / Employee123^^!
echo.
echo   Close the individual service windows to stop the servers.
echo ============================================================================

if /I not "%~1"=="--no-browser" (
    if "!FRONTEND_OK!"=="1" (
        start "" "http://localhost:%FRONTEND_PORT%/"
    )
)

popd
pause
endlocal
exit /b 0

:fail_exit
popd
pause
endlocal
exit /b 1

:check_port
node -e "const net=require('net'),p=Number(process.argv[1]),h=['127.0.0.1','::1'];let n=h.length;for(const x of h){let d=false;const s=net.createConnection({host:x,port:p});s.setTimeout(350);s.on('connect',()=>{d=true;s.destroy();process.exit(0)});const f=()=>{if(d===true)return;d=true;s.destroy();if(--n===0)process.exit(1)};s.on('error',f);s.on('timeout',f);}" %~1 >nul 2>&1
exit /b %ERRORLEVEL%
