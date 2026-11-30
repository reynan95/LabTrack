@echo off
setlocal

set "ROOT_DIR=%~dp0.."
pushd "%ROOT_DIR%\frontend"
if errorlevel 1 (
    echo [ERRO] Diretorio frontend nao encontrado.
    exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
    echo [ERRO] npm nao encontrado no PATH. Instale o Node.js LTS e tente novamente.
    popd
    exit /b 1
)

echo [LabTrack] Instalando dependencias do front-end (npm install) ...
call npm install
set "EXIT_CODE=%ERRORLEVEL%"

if "%EXIT_CODE%"=="0" (
    echo [LabTrack] Setup do front-end concluido com sucesso!
) else (
    echo [ERRO] Falha ao instalar dependencias do front-end ^(codigo %EXIT_CODE%^).
)

popd
endlocal & exit /b %EXIT_CODE%
