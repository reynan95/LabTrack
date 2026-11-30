"""Gerenciamento da conexao e inicializacao do banco SQLite do LabTrack."""

from __future__ import annotations

import argparse
import os
import sqlite3
from collections.abc import Iterator
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATABASE_DIR = BASE_DIR / "database"
DEFAULT_DB_PATH = BASE_DIR / "data" / "labtrack.db"
SCHEMA_PATH = DATABASE_DIR / "schema.sql"
SEED_PATH = DATABASE_DIR / "seed.sql"


def get_db_path() -> Path:
    """Retorna o caminho efetivo do arquivo SQLite (respeitando LABTRACK_DB_PATH)."""
    env_path = os.getenv("LABTRACK_DB_PATH")
    if env_path and env_path.strip():
        return Path(env_path.strip())
    return DEFAULT_DB_PATH


def get_connection() -> sqlite3.Connection:
    """Abre uma conexao SQLite configurada com Row factory e chaves estrangeiras ativas."""
    db_path = get_db_path()
    db_path.parent.mkdir(parents=True, exist_ok=True)

    # check_same_thread=False evita erros caso o ciclo de vida da requisicao FastAPI
    # feche a conexao em uma worker thread diferente da que a criou.
    conn = sqlite3.connect(db_path, timeout=5.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA busy_timeout = 5000;")
    return conn


def get_db() -> Iterator[sqlite3.Connection]:
    """Fornece uma conexao SQLite por requisicao FastAPI e garante seu fechamento."""
    conn = get_connection()
    try:
        yield conn
    finally:
        conn.close()


def _remove_db_files(db_path: Path) -> None:
    """Remove o arquivo principal do banco e eventuais arquivos auxiliares do SQLite."""
    for suffix in ("", "-journal", "-wal", "-shm"):
        candidate = Path(f"{db_path}{suffix}")
        if candidate.exists():
            candidate.unlink()


def _database_is_empty(conn: sqlite3.Connection) -> bool:
    """Verifica se as tabelas principais ainda estao vazias antes de aplicar seed."""
    for table in ("equipamentos", "solicitantes", "emprestimos"):
        total = conn.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
        if total > 0:
            return False
    return True


def init_db(reset: bool = False, load_seed: bool = False) -> Path:
    """Inicializa o banco aplicando schema.sql e, opcionalmente, os dados de seed.sql."""
    db_path = get_db_path()

    if reset:
        _remove_db_files(db_path)

    schema_sql = SCHEMA_PATH.read_text(encoding="utf-8")
    seed_sql = SEED_PATH.read_text(encoding="utf-8") if load_seed else None

    conn = get_connection()
    try:
        conn.executescript(schema_sql)
        conn.execute("PRAGMA foreign_keys = ON;")

        if seed_sql is not None and (reset or _database_is_empty(conn)):
            conn.executescript(seed_sql)
            conn.execute("PRAGMA foreign_keys = ON;")

        conn.commit()
    finally:
        conn.close()

    return db_path


def _parse_args() -> argparse.Namespace:
    """Interpreta os argumentos de linha de comando para inicializacao do banco."""
    parser = argparse.ArgumentParser(
        description="Inicializa e opcionalmente popula o banco SQLite do LabTrack."
    )
    parser.add_argument(
        "--reset",
        action="store_true",
        help="Remove o banco existente antes de recriar tabelas e indices.",
    )
    parser.add_argument(
        "--seed",
        action="store_true",
        help="Carrega os dados iniciais de demonstracao (seed.sql).",
    )
    return parser.parse_args()


if __name__ == "__main__":
    args = _parse_args()
    target_path = init_db(reset=args.reset, load_seed=args.seed)
    print(f"Banco LabTrack pronto em: {target_path}")
