"""Rotas HTTP para registro, consulta e devolucao de emprestimos."""

from __future__ import annotations

import sqlite3

from fastapi import APIRouter, Depends, Query, status

from app.database import get_db
from app.schemas import EmprestimoCreate, EmprestimoOut
from app.services import emprestimos_service

router = APIRouter(prefix="/emprestimos", tags=["Empréstimos"])


@router.get("", response_model=list[EmprestimoOut])
def listar_emprestimos(
    situacao: str | None = Query(default=None),
    conn: sqlite3.Connection = Depends(get_db),
) -> list[dict]:
    """Lista emprestimos com situacao calculada em tempo real e filtro opcional."""
    return emprestimos_service.list_emprestimos(conn, situacao=situacao)


@router.post("", response_model=EmprestimoOut, status_code=status.HTTP_201_CREATED)
def registrar_emprestimo(
    payload: EmprestimoCreate,
    conn: sqlite3.Connection = Depends(get_db),
) -> dict:
    """Registra um novo emprestimo aplicando todas as regras de negocio."""
    return emprestimos_service.create_emprestimo(conn, payload)


@router.patch("/{emprestimo_id}/devolucao", response_model=EmprestimoOut)
def registrar_devolucao(
    emprestimo_id: int,
    conn: sqlite3.Connection = Depends(get_db),
) -> dict:
    """Registra a devolucao de um emprestimo em aberto e libera o equipamento."""
    return emprestimos_service.registrar_devolucao(conn, emprestimo_id)
