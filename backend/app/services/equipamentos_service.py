"""Regras de negocio e acesso a dados para o recurso Equipamentos."""

from __future__ import annotations

import sqlite3
from typing import Any

from app.errors import BadRequestError, ConflictError, NotFoundError
from app.schemas import EquipamentoCreate, EquipamentoUpdate

VALID_EQUIPAMENTO_STATUS = ("disponivel", "emprestado", "manutencao")

_SELECT_EQUIPAMENTO = (
    "SELECT id, nome, categoria, numero_patrimonio, status, criado_em "
    "FROM equipamentos"
)


def _begin_immediate(conn: sqlite3.Connection) -> None:
    """Inicia uma transacao imediata no SQLite para operacoes atomicas."""
    if conn.in_transaction:
        conn.commit()
    conn.execute("BEGIN IMMEDIATE")


def _get_equipamento_or_404(conn: sqlite3.Connection, equipamento_id: int) -> sqlite3.Row:
    """Busca um equipamento pelo ID ou dispara NotFoundError (404)."""
    row = conn.execute(
        f"{_SELECT_EQUIPAMENTO} WHERE id = ?",
        (equipamento_id,),
    ).fetchone()
    if row is None:
        raise NotFoundError(f"Equipamento com id {equipamento_id} não encontrado.")
    return row


def _ensure_patrimonio_unico(
    conn: sqlite3.Connection,
    numero_patrimonio: str,
    exclude_id: int | None = None,
) -> None:
    """Garante unicidade de numero_patrimonio ignorando maiusculas/espacos (Regra 6)."""
    if exclude_id is None:
        existing = conn.execute(
            "SELECT id FROM equipamentos "
            "WHERE LOWER(TRIM(numero_patrimonio)) = LOWER(TRIM(?))",
            (numero_patrimonio,),
        ).fetchone()
    else:
        existing = conn.execute(
            "SELECT id FROM equipamentos "
            "WHERE LOWER(TRIM(numero_patrimonio)) = LOWER(TRIM(?)) AND id != ?",
            (numero_patrimonio, exclude_id),
        ).fetchone()

    if existing is not None:
        raise ConflictError(
            f"Já existe um equipamento cadastrado com o número de patrimônio '{numero_patrimonio}'."
        )


def list_equipamentos(
    conn: sqlite3.Connection,
    status: str | None = None,
) -> list[dict[str, Any]]:
    """Lista equipamentos ordenados do mais recente ao mais antigo, com filtro opcional."""
    if status is not None and status not in VALID_EQUIPAMENTO_STATUS:
        raise BadRequestError(
            "Filtro 'status' inválido. Valores permitidos: disponivel, emprestado, manutencao."
        )

    if status is not None:
        rows = conn.execute(
            f"{_SELECT_EQUIPAMENTO} WHERE status = ? ORDER BY id DESC",
            (status,),
        ).fetchall()
    else:
        rows = conn.execute(f"{_SELECT_EQUIPAMENTO} ORDER BY id DESC").fetchall()

    return [dict(row) for row in rows]


def create_equipamento(
    conn: sqlite3.Connection,
    payload: EquipamentoCreate,
) -> dict[str, Any]:
    """Cadastra um novo equipamento respeitando unicidade e bloqueando status 'emprestado'."""
    if payload.status == "emprestado":
        raise BadRequestError(
            "Não é possível cadastrar um equipamento já com status 'emprestado'. "
            "Para emprestar, cadastre como disponível e registre um empréstimo."
        )

    _begin_immediate(conn)
    try:
        _ensure_patrimonio_unico(conn, payload.numero_patrimonio)
        cursor = conn.execute(
            """
            INSERT INTO equipamentos (nome, categoria, numero_patrimonio, status)
            VALUES (?, ?, ?, ?)
            """,
            (
                payload.nome,
                payload.categoria,
                payload.numero_patrimonio,
                payload.status,
            ),
        )
        conn.commit()
        equipamento_id = int(cursor.lastrowid)
    except sqlite3.IntegrityError as exc:
        if conn.in_transaction:
            conn.rollback()
        raise ConflictError(
            f"Já existe um equipamento cadastrado com o número de patrimônio '{payload.numero_patrimonio}'."
        ) from exc
    except Exception:
        if conn.in_transaction:
            conn.rollback()
        raise

    created = _get_equipamento_or_404(conn, equipamento_id)
    return dict(created)


def update_equipamento(
    conn: sqlite3.Connection,
    equipamento_id: int,
    payload: EquipamentoUpdate,
) -> dict[str, Any]:
    """Atualiza dados cadastrais e status protegendo a integridade de itens emprestados."""
    _begin_immediate(conn)
    try:
        existing = _get_equipamento_or_404(conn, equipamento_id)
        _ensure_patrimonio_unico(
            conn, payload.numero_patrimonio, exclude_id=equipamento_id
        )

        current_status = existing["status"]
        target_status = payload.status if payload.status is not None else current_status

        if current_status == "emprestado" and target_status != "emprestado":
            raise ConflictError(
                "Equipamento emprestado só pode ter o status alterado ao registrar a devolução."
            )

        if current_status != "emprestado" and target_status == "emprestado":
            raise BadRequestError(
                "Para emprestar um equipamento, registre um novo empréstimo."
            )

        conn.execute(
            """
            UPDATE equipamentos
            SET nome = ?, categoria = ?, numero_patrimonio = ?, status = ?
            WHERE id = ?
            """,
            (
                payload.nome,
                payload.categoria,
                payload.numero_patrimonio,
                target_status,
                equipamento_id,
            ),
        )
        conn.commit()
    except sqlite3.IntegrityError as exc:
        if conn.in_transaction:
            conn.rollback()
        raise ConflictError(
            f"Já existe um equipamento cadastrado com o número de patrimônio '{payload.numero_patrimonio}'."
        ) from exc
    except Exception:
        if conn.in_transaction:
            conn.rollback()
        raise

    updated = _get_equipamento_or_404(conn, equipamento_id)
    return dict(updated)


def delete_equipamento(conn: sqlite3.Connection, equipamento_id: int) -> dict[str, str]:
    """Exclui equipamento somente se nao estiver emprestado nem possuir historico."""
    _begin_immediate(conn)
    try:
        existing = _get_equipamento_or_404(conn, equipamento_id)

        if existing["status"] == "emprestado":
            raise ConflictError("Não é possível excluir um equipamento que está emprestado.")

        has_history = conn.execute(
            "SELECT 1 FROM emprestimos WHERE equipamento_id = ? LIMIT 1",
            (equipamento_id,),
        ).fetchone()
        if has_history is not None:
            raise ConflictError(
                "Não é possível excluir um equipamento que possui histórico de empréstimos. "
                "Altere o status para manutenção se desejar inativá-lo."
            )

        conn.execute("DELETE FROM equipamentos WHERE id = ?", (equipamento_id,))
        conn.commit()
    except sqlite3.IntegrityError as exc:
        if conn.in_transaction:
            conn.rollback()
        raise ConflictError(
            "Não é possível excluir um equipamento que possui histórico de empréstimos. "
            "Altere o status para manutenção se desejar inativá-lo."
        ) from exc
    except Exception:
        if conn.in_transaction:
            conn.rollback()
        raise

    return {"detail": "Equipamento excluído com sucesso."}
