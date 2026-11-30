@echo off
setlocal

REM Resolve a raiz do repositorio a partir da pasta scripts\ usando %~dp0..
set "ROOT_DIR=%~dp0.."
pushd "%ROOT_DIR%\backend"
if errorlevel 1 (
    echo [ERRO] Diretorio backend nao encontrado.
    exit /b 1
)

REM Detecta Python 3 valido no PATH (evitando o atalho falso da Microsoft Store)
set "PYTHON_CMD="
python -c "import sys" >nul 2>&1
if not errorlevel 1 set "PYTHON_CMD=python"
if not defined PYTHON_CMD (
    py -3 -c "import sys" >nul 2>&1
    if not errorlevel 1 set "PYTHON_CMD=py -3"
)

if not defined PYTHON_CMD (
    echo [ERRO] Python 3 nao encontrado no PATH. Instale o Python 3 e tente novamente.
    popd
    exit /b 1
)

if not exist ".venv\Scripts\python.exe" (
    echo [LabTrack] Criando ambiente virtual em backend\.venv ...
    %PYTHON_CMD% -m venv .venv
    if errorlevel 1 (
        echo [ERRO] Falha ao criar o ambiente virtual backend\.venv.
        popd
        exit /b 1
    )
) else (
    echo [LabTrack] Ambiente virtual backend\.venv ja existe. Reutilizando...
)

echo [LabTrack] Instalando dependencias de requirements.txt ...
".venv\Scripts\python.exe" -m pip install -r requirements.txt
if errorlevel 1 (
    echo [ERRO] Falha ao instalar dependencias Python.
    popd
    exit /b 1
)

echo [LabTrack] Inicializando banco SQLite com schema e seed ...
".venv\Scripts\python.exe" -m app.database --reset --seed
if errorlevel 1 (
    echo [ERRO] Falha ao inicializar o banco de dados.
    popd
    exit /b 1
)

echo [LabTrack] Setup do backend concluido com sucesso!
popd
endlocal
exit /b 0
