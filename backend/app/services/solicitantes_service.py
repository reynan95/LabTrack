"""Regras de negocio e acesso a dados para o recurso Solicitantes."""

from __future__ import annotations

import sqlite3
from typing import Any

from app.errors import BadRequestError, ConflictError
from app.schemas import SolicitanteCreate

# Limite maximo de emprestimos simultaneos em aberto por perfil (Regra 3)
LIMITE_EMPRESTIMOS_POR_TIPO: dict[str, int] = {
    "aluno": 1,
    "professor": 3,
}

# Prazo automatico de devolucao em dias por perfil (Regra 4)
PRAZO_DIAS_POR_TIPO: dict[str, int] = {
    "aluno": 2,
    "professor": 7,
}


def list_solicitantes(
    conn: sqlite3.Connection,
    tipo: str | None = None,
) -> list[dict[str, Any]]:
    """Lista solicitantes com contagem de emprestimos ativos e limite por perfil."""
    if tipo is not None and tipo not in LIMITE_EMPRESTIMOS_POR_TIPO:
        raise BadRequestError(
            "Filtro 'tipo' inválido. Valores permitidos: aluno, professor."
        )

    base_query = """
        SELECT
            s.id,
            s.nome,
            s.matricula,
            s.email,
            s.tipo,
            s.criado_em,
            COUNT(CASE WHEN e.id IS NOT NULL AND e.data_devolucao IS NULL THEN 1 END)
                AS emprestimos_ativos
        FROM solicitantes s
        LEFT JOIN emprestimos e ON e.solicitante_id = s.id
    """

    if tipo is not None:
        rows = conn.execute(
            f"{base_query} WHERE s.tipo = ? GROUP BY s.id ORDER BY s.nome ASC",
            (tipo,),
        ).fetchall()
    else:
        rows = conn.execute(
            f"{base_query} GROUP BY s.id ORDER BY s.nome ASC"
        ).fetchall()

    resultado: list[dict[str, Any]] = []
    for row in rows:
        item = dict(row)
        item["limite_emprestimos"] = LIMITE_EMPRESTIMOS_POR_TIPO[item["tipo"]]
        resultado.append(item)
    return resultado


def create_solicitante(
    conn: sqlite3.Connection,
    payload: SolicitanteCreate,
) -> dict[str, Any]:
    """Cadastra aluno ou professor validando unicidade de matricula e e-mail."""
    email_normalizado = str(payload.email).strip().lower()

    dup_matricula = conn.execute(
        "SELECT id FROM solicitantes WHERE LOWER(TRIM(matricula)) = LOWER(TRIM(?))",
        (payload.matricula,),
    ).fetchone()
    if dup_matricula is not None:
        raise ConflictError(
            f"Já existe um solicitante cadastrado com a matrícula '{payload.matricula}'."
        )

    dup_email = conn.execute(
        "SELECT id FROM solicitantes WHERE LOWER(TRIM(email)) = LOWER(TRIM(?))",
        (email_normalizado,),
    ).fetchone()
    if dup_email is not None:
        raise ConflictError(
            f"Já existe um solicitante cadastrado com o e-mail '{email_normalizado}'."
        )

    try:
        cursor = conn.execute(
            """
            INSERT INTO solicitantes (nome, matricula, email, tipo)
            VALUES (?, ?, ?, ?)
            """,
            (payload.nome, payload.matricula, email_normalizado, payload.tipo),
        )
        conn.commit()
    except sqlite3.IntegrityError as exc:
        conn.rollback()
        raise ConflictError(
            "Já existe um solicitante cadastrado com esta matrícula ou e-mail."
        ) from exc

    created = conn.execute(
        "SELECT id, nome, matricula, email, tipo, criado_em FROM solicitantes WHERE id = ?",
        (int(cursor.lastrowid),),
    ).fetchone()

    item = dict(created)
    item["emprestimos_ativos"] = 0
    item["limite_emprestimos"] = LIMITE_EMPRESTIMOS_POR_TIPO[item["tipo"]]
    return item
