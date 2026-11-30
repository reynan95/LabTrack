"""Rotas HTTP para o cadastro e listagem de solicitantes (alunos e professores)."""

from __future__ import annotations

import sqlite3

from fastapi import APIRouter, Depends, Query, status

from app.database import get_db
from app.schemas import SolicitanteCreate, SolicitanteOut
from app.services import solicitantes_service

router = APIRouter(prefix="/solicitantes", tags=["Solicitantes"])


@router.get("", response_model=list[SolicitanteOut])
def listar_solicitantes(
    tipo: str | None = Query(default=None),
    conn: sqlite3.Connection = Depends(get_db),
) -> list[dict]:
    """Lista solicitantes com contagem de emprestimos ativos e limite por perfil."""
    return solicitantes_service.list_solicitantes(conn, tipo=tipo)


@router.post("", response_model=SolicitanteOut, status_code=status.HTTP_201_CREATED)
def cadastrar_solicitante(
    payload: SolicitanteCreate,
    conn: sqlite3.Connection = Depends(get_db),
) -> dict:
    """Cadastra um novo aluno ou professor no LabTrack."""
    return solicitantes_service.create_solicitante(conn, payload)
