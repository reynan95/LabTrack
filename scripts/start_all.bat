@echo off
setlocal

pushd "%~dp0.."
if errorlevel 1 (
    echo [ERRO] Diretorio raiz do projeto nao encontrado.
    exit /b 1
)
set "ROOT_DIR=%CD%"
popd

if not exist "%ROOT_DIR%\backend\.venv\Scripts\python.exe" (
    echo [ERRO] Ambiente virtual do back-end nao encontrado. Execute scripts\setup_backend.bat primeiro.
    exit /b 1
)

if not exist "%ROOT_DIR%\frontend\node_modules" (
    echo [ERRO] Dependencias do front-end nao encontradas. Execute scripts\setup_frontend.bat primeiro.
    exit /b 1
)

echo [LabTrack] Abrindo Back-end e Front-end em janelas separadas do cmd.exe ...
start "LabTrack Backend" /D "%ROOT_DIR%" cmd /k "call scripts\run_backend.bat"
start "LabTrack Frontend" /D "%ROOT_DIR%" cmd /k "call scripts\run_frontend.bat"

echo [LabTrack] Ambientes iniciados!
echo   - API Swagger: http://127.0.0.1:8000/docs
echo   - Front-end:   http://127.0.0.1:5173
endlocal
exit /b 0
