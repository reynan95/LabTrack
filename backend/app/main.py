"""Ponto de entrada da aplicacao FastAPI LabTrack."""

from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import get_db_path, init_db
from app.errors import register_exception_handlers
from app.routers.emprestimos import router as emprestimos_router
from app.routers.equipamentos import router as equipamentos_router
from app.routers.solicitantes import router as solicitantes_router


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    """Garante que o arquivo SQLite e o esquema existam no startup da API."""
    if not get_db_path().exists():
        init_db(reset=False, load_seed=False)
    yield


app = FastAPI(
    title="LabTrack API",
    version="1.0.0",
    description=(
        "API REST para controle de equipamentos, solicitantes e emprestimos "
        "em laboratorio escolar de informatica."
    ),
    lifespan=lifespan,
)

# Configura CORS para o front-end Vite/React em desenvolvimento local
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_exception_handlers(app)

app.include_router(equipamentos_router)
app.include_router(solicitantes_router)
app.include_router(emprestimos_router)


@app.get("/health", tags=["Sistema"])
def health_check() -> dict[str, str]:
    """Verifica se a API esta ativa e pronta para receber requisicoes."""
    return {"status": "ok"}
