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

echo [LabTrack] Subindo front-end Vite em http://127.0.0.1:5173 ...
call npm run dev
set "EXIT_CODE=%ERRORLEVEL%"

if "%EXIT_CODE%"=="0" (
    echo [LabTrack] Servidor Vite encerrado com sucesso.
) else (
    echo [LabTrack] Servidor Vite finalizado com codigo %EXIT_CODE%.
)

popd
endlocal & exit /b %EXIT_CODE%
