@echo off
setlocal

set "ROOT_DIR=%~dp0.."
pushd "%ROOT_DIR%\frontend"
if errorlevel 1 (
    echo [ERRO] Diretorio frontend nao encontrado.
    exit /b 1
)

if not exist "node_modules" (
    echo [ERRO] Pasta node_modules nao encontrada. Execute scripts\setup_frontend.bat primeiro.
    popd
    exit /b 1
)

echo [LabTrack] Gerando build de producao do front-end (npm run build) ...
call npm run build
set "EXIT_CODE=%ERRORLEVEL%"

if "%EXIT_CODE%"=="0" (
    echo [LabTrack] Build do front-end concluido com sucesso em frontend\dist!
) else (
    echo [ERRO] Falha no build do front-end ^(codigo %EXIT_CODE%^).
)

popd
endlocal & exit /b %EXIT_CODE%
