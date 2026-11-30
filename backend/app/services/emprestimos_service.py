"""Regras de negocio e controle transacional para o recurso Emprestimos."""

from __future__ import annotations

import sqlite3
from datetime import date, timedelta
from typing import Any

from app.errors import BadRequestError, ConflictError, NotFoundError
from app.schemas import EmprestimoCreate
from app.services.solicitantes_service import (
    LIMITE_EMPRESTIMOS_POR_TIPO,
    PRAZO_DIAS_POR_TIPO,
)

VALID_SITUACOES = ("ativo", "atrasado", "devolvido")

_EMPRESTIMO_JOIN_SELECT = """
    SELECT
        e.id,
        e.equipamento_id,
        e.solicitante_id,
        e.data_retirada,
        e.data_prevista_devolucao,
        e.data_devolucao,
        eq.id AS eq_id,
        eq.nome AS eq_nome,
        eq.categoria AS eq_categoria,
        eq.numero_patrimonio AS eq_numero_patrimonio,
        eq.status AS eq_status,
        s.id AS sol_id,
        s.nome AS sol_nome,
        s.matricula AS sol_matricula,
        s.email AS sol_email,
        s.tipo AS sol_tipo
    FROM emprestimos e
    INNER JOIN equipamentos eq ON eq.id = e.equipamento_id
    INNER JOIN solicitantes s ON s.id = e.solicitante_id
"""


def _begin_immediate(conn: sqlite3.Connection) -> None:
    """Inicia uma transacao imediata no SQLite para operacoes atomicas."""
    if conn.in_transaction:
        conn.commit()
    conn.execute("BEGIN IMMEDIATE")


def _calcular_situacao_e_atraso(
    data_prevista_devolucao: str,
    data_devolucao: str | None,
    hoje: date,
) -> tuple[str, int]:
    """Calcula situacao dinamica e dias de atraso com base na data local atual (Regra 5)."""
    if data_devolucao is not None:
        return ("devolvido", 0)

    prevista = date.fromisoformat(data_prevista_devolucao)
    if prevista < hoje:
        return ("atrasado", (hoje - prevista).days)

    return ("ativo", 0)


def _map_emprestimo_row(row: sqlite3.Row, hoje: date) -> dict[str, Any]:
    """Monta o dicionario completo de resposta do emprestimo a partir da linha JOIN."""
    situacao, dias_atraso = _calcular_situacao_e_atraso(
        row["data_prevista_devolucao"],
        row["data_devolucao"],
        hoje,
    )
    return {
        "id": row["id"],
        "equipamento_id": row["equipamento_id"],
        "solicitante_id": row["solicitante_id"],
        "data_retirada": row["data_retirada"],
        "data_prevista_devolucao": row["data_prevista_devolucao"],
        "data_devolucao": row["data_devolucao"],
        "situacao": situacao,
        "dias_atraso": dias_atraso,
        "equipamento": {
            "id": row["eq_id"],
            "nome": row["eq_nome"],
            "categoria": row["eq_categoria"],
            "numero_patrimonio": row["eq_numero_patrimonio"],
            "status": row["eq_status"],
        },
        "solicitante": {
            "id": row["sol_id"],
            "nome": row["sol_nome"],
            "matricula": row["sol_matricula"],
            "email": row["sol_email"],
            "tipo": row["sol_tipo"],
        },
    }


def _fetch_emprestimo_or_404(
    conn: sqlite3.Connection,
    emprestimo_id: int,
    hoje: date,
) -> dict[str, Any]:
    """Carrega um emprestimo completo pelo ID ou dispara NotFoundError (404)."""
    row = conn.execute(
        f"{_EMPRESTIMO_JOIN_SELECT} WHERE e.id = ?",
        (emprestimo_id,),
    ).fetchone()
    if row is None:
        raise NotFoundError(f"Empréstimo com id {emprestimo_id} não encontrado.")
    return _map_emprestimo_row(row, hoje)


def _sort_key(item: dict[str, Any]) -> tuple[int, int, int]:
    """Ordena atrasados primeiro, depois ativos por vencimento proximo, depois devolvidos."""
    situacao_item = item["situacao"]
    if situacao_item == "atrasado":
        prevista_ord = date.fromisoformat(item["data_prevista_devolucao"]).toordinal()
        return (0, prevista_ord, -item["id"])
    if situacao_item == "ativo":
        prevista_ord = date.fromisoformat(item["data_prevista_devolucao"]).toordinal()
        return (1, prevista_ord, -item["id"])

    devolucao_ord = date.fromisoformat(item["data_devolucao"]).toordinal()
    return (2, -devolucao_ord, -item["id"])


def list_emprestimos(
    conn: sqlite3.Connection,
    situacao: str | None = None,
) -> list[dict[str, Any]]:
    """Lista emprestimos com situacao calculada em tempo real e filtro opcional."""
    if situacao is not None and situacao not in VALID_SITUACOES:
        raise BadRequestError(
            "Filtro 'situacao' inválido. Valores permitidos: ativo, atrasado, devolvido."
        )

    hoje = date.today()
    rows = conn.execute(_EMPRESTIMO_JOIN_SELECT).fetchall()
    itens = [_map_emprestimo_row(row, hoje) for row in rows]

    if situacao is not None:
        itens = [item for item in itens if item["situacao"] == situacao]

    itens.sort(key=_sort_key)
    return itens


def create_emprestimo(
    conn: sqlite3.Connection,
    payload: EmprestimoCreate,
) -> dict[str, Any]:
    """Registra retirada aplicando regras de disponibilidade, limite, prazo e transacao."""
    hoje = date.today()
    _begin_immediate(conn)
    try:
        equip = conn.execute(
            "SELECT id, nome, status FROM equipamentos WHERE id = ?",
            (payload.equipamento_id,),
        ).fetchone()
        if equip is None:
            raise NotFoundError(
                f"Equipamento com id {payload.equipamento_id} não encontrado."
            )

        solicitante = conn.execute(
            "SELECT id, nome, tipo FROM solicitantes WHERE id = ?",
            (payload.solicitante_id,),
        ).fetchone()
        if solicitante is None:
            raise NotFoundError(
                f"Solicitante com id {payload.solicitante_id} não encontrado."
            )

        # Regra 1: somente equipamentos 'disponivel' podem ser emprestados
        status_equip = equip["status"]
        if status_equip == "emprestado":
            raise ConflictError(
                f"Equipamento '{equip['nome']}' já está emprestado no momento."
            )
        if status_equip == "manutencao":
            raise ConflictError(
                f"Equipamento '{equip['nome']}' está em manutenção e não pode ser emprestado."
            )
        if status_equip != "disponivel":
            raise ConflictError(
                f"Equipamento '{equip['nome']}' não está disponível para empréstimo."
            )

        # Regra 3: limite de emprestimos simultaneos por tipo de solicitante
        ativos = conn.execute(
            """
            SELECT COUNT(*)
            FROM emprestimos
            WHERE solicitante_id = ? AND data_devolucao IS NULL
            """,
            (payload.solicitante_id,),
        ).fetchone()[0]
        tipo_solicitante = solicitante["tipo"]
        limite = LIMITE_EMPRESTIMOS_POR_TIPO[tipo_solicitante]
        if ativos >= limite:
            raise ConflictError(
                f"Limite de empréstimos simultâneos atingido para {tipo_solicitante} "
                f"({ativos}/{limite}). Registre uma devolução antes de realizar nova retirada."
            )

        # Regra 4: calculo automatico de retirada e prazo previsto
        prazo_dias = PRAZO_DIAS_POR_TIPO[tipo_solicitante]
        data_retirada = hoje.isoformat()
        data_prevista_devolucao = (hoje + timedelta(days=prazo_dias)).isoformat()

        # Regra 2: criacao do emprestimo + mudanca de status atomicas
        cursor = conn.execute(
            """
            INSERT INTO emprestimos (
                equipamento_id,
                solicitante_id,
                data_retirada,
                data_prevista_devolucao,
                data_devolucao
            )
            VALUES (?, ?, ?, ?, NULL)
            """,
            (
                payload.equipamento_id,
                payload.solicitante_id,
                data_retirada,
                data_prevista_devolucao,
            ),
        )
        conn.execute(
            "UPDATE equipamentos SET status = 'emprestado' WHERE id = ?",
            (payload.equipamento_id,),
        )
        conn.commit()
        emprestimo_id = int(cursor.lastrowid)
    except Exception:
        if conn.in_transaction:
            conn.rollback()
        raise

    return _fetch_emprestimo_or_404(conn, emprestimo_id, hoje)


def registrar_devolucao(
    conn: sqlite3.Connection,
    emprestimo_id: int,
) -> dict[str, Any]:
    """Registra devolucao em transacao atomica liberando o equipamento (Regra 2)."""
    hoje = date.today()
    _begin_immediate(conn)
    try:
        emprestimo = conn.execute(
            "SELECT id, equipamento_id, data_devolucao FROM emprestimos WHERE id = ?",
            (emprestimo_id,),
        ).fetchone()
        if emprestimo is None:
            raise NotFoundError(f"Empréstimo com id {emprestimo_id} não encontrado.")

        if emprestimo["data_devolucao"] is not None:
            raise ConflictError("Este empréstimo já foi devolvido.")

        conn.execute(
            "UPDATE emprestimos SET data_devolucao = ? WHERE id = ?",
            (hoje.isoformat(), emprestimo_id),
        )
        conn.execute(
            "UPDATE equipamentos SET status = 'disponivel' WHERE id = ?",
            (emprestimo["equipamento_id"],),
        )
        conn.commit()
    except Exception:
        if conn.in_transaction:
            conn.rollback()
        raise

    return _fetch_emprestimo_or_404(conn, emprestimo_id, hoje)
