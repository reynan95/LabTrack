"""Rotas HTTP para o gerenciamento de equipamentos do laboratorio."""

from __future__ import annotations

import sqlite3

from fastapi import APIRouter, Depends, Query, status

from app.database import get_db
from app.schemas import (
    EquipamentoCreate,
    EquipamentoOut,
    EquipamentoUpdate,
    MensagemOut,
)
from app.services import equipamentos_service

router = APIRouter(prefix="/equipamentos", tags=["Equipamentos"])


@router.get("", response_model=list[EquipamentoOut])
def listar_equipamentos(
    status_filtro: str | None = Query(default=None, alias="status"),
    conn: sqlite3.Connection = Depends(get_db),
) -> list[dict]:
    """Lista equipamentos, opcionalmente filtrando por status."""
    return equipamentos_service.list_equipamentos(conn, status=status_filtro)


@router.post("", response_model=EquipamentoOut, status_code=status.HTTP_201_CREATED)
def cadastrar_equipamento(
    payload: EquipamentoCreate,
    conn: sqlite3.Connection = Depends(get_db),
) -> dict:
    """Cadastra um novo equipamento no laboratorio."""
    return equipamentos_service.create_equipamento(conn, payload)


@router.put("/{equipamento_id}", response_model=EquipamentoOut)
def atualizar_equipamento(
    equipamento_id: int,
    payload: EquipamentoUpdate,
    conn: sqlite3.Connection = Depends(get_db),
) -> dict:
    """Atualiza informacoes cadastrais e status permitido de um equipamento."""
    return equipamentos_service.update_equipamento(conn, equipamento_id, payload)


@router.delete("/{equipamento_id}", response_model=MensagemOut)
def excluir_equipamento(
    equipamento_id: int,
    conn: sqlite3.Connection = Depends(get_db),
) -> dict[str, str]:
    """Remove um equipamento livre sem historico de emprestimos."""
    return equipamentos_service.delete_equipamento(conn, equipamento_id)
