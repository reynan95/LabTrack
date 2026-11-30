@echo off
setlocal

REM Resolve a raiz do repositorio a partir da pasta scripts\ usando %~dp0..
set "ROOT_DIR=%~dp0.."
pushd "%ROOT_DIR%\backend"
if errorlevel 1 (
    echo [ERRO] Diretorio backend nao encontrado.
    exit /b 1
)

if not exist ".venv\Scripts\python.exe" (
    echo [ERRO] Ambiente virtual nao encontrado. Execute scripts\setup_backend.bat primeiro.
    popd
    exit /b 1
)

echo [LabTrack] Subindo API FastAPI em http://127.0.0.1:8000 ...
".venv\Scripts\python.exe" -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
set "EXIT_CODE=%ERRORLEVEL%"

if "%EXIT_CODE%"=="0" (
    echo [LabTrack] Servidor FastAPI encerrado com sucesso.
) else (
    echo [LabTrack] Servidor FastAPI finalizado com codigo %EXIT_CODE%.
)

popd
endlocal & exit /b %EXIT_CODE%
