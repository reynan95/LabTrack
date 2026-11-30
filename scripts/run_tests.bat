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

echo [LabTrack] Executando testes automatizados (pytest -v) ...
".venv\Scripts\python.exe" -m pytest -v %*
set "EXIT_CODE=%ERRORLEVEL%"

popd
endlocal & exit /b %EXIT_CODE%
