"""Modelos Pydantic v2 (entrada e saida) para os recursos da API LabTrack."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

EquipamentoStatus = Literal["disponivel", "emprestado", "manutencao"]
SolicitanteTipo = Literal["aluno", "professor"]
EmprestimoSituacao = Literal["ativo", "atrasado", "devolvido"]


class StrictBaseModel(BaseModel):
    """Modelo base com remocao automatica de espacos nas extremidades das strings."""

    model_config = ConfigDict(str_strip_whitespace=True)


# ----------------------------------------------------------------------------
# Equipamentos
# ----------------------------------------------------------------------------


class EquipamentoCreate(StrictBaseModel):
    """Payload de criacao de um novo equipamento no laboratorio."""

    nome: str = Field(..., min_length=1, max_length=150)
    categoria: str = Field(..., min_length=1, max_length=80)
    numero_patrimonio: str = Field(..., min_length=1, max_length=50)
    status: EquipamentoStatus = "disponivel"


class EquipamentoUpdate(StrictBaseModel):
    """Payload de edicao de dados cadastrais e status de um equipamento."""

    nome: str = Field(..., min_length=1, max_length=150)
    categoria: str = Field(..., min_length=1, max_length=80)
    numero_patrimonio: str = Field(..., min_length=1, max_length=50)
    status: EquipamentoStatus | None = None


class EquipamentoResumo(StrictBaseModel):
    """Visao resumida de equipamento embutida nas respostas de emprestimo."""

    id: int
    nome: str
    categoria: str
    numero_patrimonio: str
    status: EquipamentoStatus


class EquipamentoOut(EquipamentoResumo):
    """Representacao completa de um equipamento."""

    criado_em: str


# ----------------------------------------------------------------------------
# Solicitantes
# ----------------------------------------------------------------------------


class SolicitanteCreate(StrictBaseModel):
    """Payload de cadastro de aluno ou professor."""

    nome: str = Field(..., min_length=1, max_length=150)
    matricula: str = Field(..., min_length=1, max_length=50)
    email: EmailStr
    tipo: SolicitanteTipo


class SolicitanteResumo(StrictBaseModel):
    """Visao resumida de solicitante embutida nas respostas de emprestimo."""

    id: int
    nome: str
    matricula: str
    email: str
    tipo: SolicitanteTipo


class SolicitanteOut(SolicitanteResumo):
    """Representacao completa de solicitante com contagem e limite de emprestimos."""

    criado_em: str
    emprestimos_ativos: int
    limite_emprestimos: int


# ----------------------------------------------------------------------------
# Emprestimos
# ----------------------------------------------------------------------------


class EmprestimoCreate(StrictBaseModel):
    """Payload de registro de retirada de equipamento."""

    equipamento_id: int = Field(..., gt=0)
    solicitante_id: int = Field(..., gt=0)


class EmprestimoOut(StrictBaseModel):
    """Representacao completa de emprestimo com situacao dinamica e relacionamentos."""

    id: int
    equipamento_id: int
    solicitante_id: int
    data_retirada: str
    data_prevista_devolucao: str
    data_devolucao: str | None
    situacao: EmprestimoSituacao
    dias_atraso: int
    equipamento: EquipamentoResumo
    solicitante: SolicitanteResumo


class MensagemOut(StrictBaseModel):
    """Resposta padronizada de operacoes que retornam confirmacao textual."""

    detail: str
