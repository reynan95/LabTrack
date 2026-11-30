"""Excecoes de dominio e handlers globais padronizados para a API LabTrack."""

from __future__ import annotations

import sqlite3
from typing import Any

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


class AppError(Exception):
    """Excecao base de regras de negocio com status HTTP e mensagem clara."""

    status_code: int = status.HTTP_400_BAD_REQUEST

    def __init__(self, detail: str, status_code: int | None = None) -> None:
        super().__init__(detail)
        self.detail = detail
        if status_code is not None:
            self.status_code = status_code


class BadRequestError(AppError):
    """Erro 400 para parametros de consulta ou operacoes semanticamente invalidas."""

    status_code = status.HTTP_400_BAD_REQUEST


class NotFoundError(AppError):
    """Erro 404 quando um recurso solicitado nao existe no banco."""

    status_code = status.HTTP_404_NOT_FOUND


class ConflictError(AppError):
    """Erro 409 para violacoes de estado, unicidade, limite ou integridade referencial."""

    status_code = status.HTTP_409_CONFLICT


def _format_field_name(loc: tuple[Any, ...]) -> str:
    """Extrai o nome legivel do campo a partir da localizacao do erro Pydantic."""
    parts = [str(part) for part in loc if part not in ("body", "query", "path")]
    return ".".join(parts) if parts else "requisicao"


def _translate_validation_error(err: dict[str, Any]) -> str:
    """Converte um item de erro de validacao Pydantic v2 para mensagem em portugues."""
    err_type = str(err.get("type", ""))
    campo = _format_field_name(tuple(err.get("loc", ())))
    ctx = err.get("ctx") or {}
    msg = str(err.get("msg", "Valor invalido."))

    if err_type == "missing":
        return f"Campo '{campo}' é obrigatório."
    if err_type == "string_too_short":
        min_len = ctx.get("min_length", 1)
        if min_len == 1:
            return f"Campo '{campo}' não pode ficar vazio."
        return f"Campo '{campo}' deve ter pelo menos {min_len} caracteres."
    if err_type == "string_too_long":
        max_len = ctx.get("max_length", "")
        return f"Campo '{campo}' excede o limite de {max_len} caracteres."
    if err_type == "literal_error":
        expected = ctx.get("expected", "")
        return f"Valor inválido para '{campo}'. Valores permitidos: {expected}."
    if err_type == "int_parsing":
        return f"Campo '{campo}' deve ser um número inteiro válido."
    if err_type == "greater_than":
        return f"Campo '{campo}' deve ser maior que {ctx.get('gt')}."
    if err_type == "json_invalid":
        return "Corpo da requisição não contém JSON válido."
    if err_type == "value_error":
        if "email" in campo.lower() or "email address" in msg.lower():
            return f"Campo '{campo}' inválido. Informe um endereço de e-mail válido."
        clean_msg = msg.removeprefix("Value error, ").strip()
        return f"Campo '{campo}': {clean_msg}."

    return f"Campo '{campo}': {msg}."


async def _app_error_handler(_: Request, exc: AppError) -> JSONResponse:
    """Retorna erros de dominio no formato padronizado {'detail': '...'}."""
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})


async def _validation_error_handler(
    _: Request, exc: RequestValidationError
) -> JSONResponse:
    """Traduz erros de validacao 422 do Pydantic para mensagens legiveis em portugues."""
    mensagens = [_translate_validation_error(err) for err in exc.errors()]
    detail = " ".join(dict.fromkeys(mensagens)) or "Dados de entrada inválidos."
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"detail": detail},
    )


async def _sqlite_integrity_handler(
    _: Request, __: sqlite3.IntegrityError
) -> JSONResponse:
    """Rede de seguranca caso alguma restricao SQLite escape das checagens previas."""
    return JSONResponse(
        status_code=status.HTTP_409_CONFLICT,
        content={"detail": "Conflito de integridade com os dados já registrados."},
    )


def register_exception_handlers(app: FastAPI) -> None:
    """Registra todos os handlers globais na instancia FastAPI."""
    app.add_exception_handler(AppError, _app_error_handler)
    app.add_exception_handler(RequestValidationError, _validation_error_handler)
    app.add_exception_handler(sqlite3.IntegrityError, _sqlite_integrity_handler)
