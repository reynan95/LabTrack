"""Suite de testes de integracao da API REST LabTrack com banco SQLite temporario."""

from __future__ import annotations

import sys
from collections.abc import Iterator
from datetime import date, timedelta
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.database import DEFAULT_DB_PATH, get_connection, get_db_path, init_db
from app.main import app


@pytest.fixture()
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    """Cria um banco SQLite isolado em tmp_path para nunca alterar labtrack.db."""
    test_db = tmp_path / "labtrack_test.db"
    monkeypatch.setenv("LABTRACK_DB_PATH", str(test_db))

    assert get_db_path() == test_db
    assert get_db_path() != DEFAULT_DB_PATH

    init_db(reset=True, load_seed=False)
    with TestClient(app) as test_client:
        yield test_client


def _criar_equipamento(
    client: TestClient,
    *,
    nome: str = "Notebook Dell Latitude 3440",
    categoria: str = "Notebook",
    numero_patrimonio: str = "PAT-001",
    status: str = "disponivel",
) -> dict:
    """Helper local para cadastrar equipamento e validar retorno 201."""
    resp = client.post(
        "/equipamentos",
        json={
            "nome": nome,
            "categoria": categoria,
            "numero_patrimonio": numero_patrimonio,
            "status": status,
        },
    )
    assert resp.status_code == 201, resp.text
    return resp.json()


def _criar_solicitante(
    client: TestClient,
    *,
    nome: str = "Lucas Mendes",
    matricula: str = "2026001",
    email: str = "lucas.mendes@escola.edu.br",
    tipo: str = "aluno",
) -> dict:
    """Helper local para cadastrar solicitante e validar retorno 201."""
    resp = client.post(
        "/solicitantes",
        json={
            "nome": nome,
            "matricula": matricula,
            "email": email,
            "tipo": tipo,
        },
    )
    assert resp.status_code == 201, resp.text
    return resp.json()


def test_health_e_lifespan_cria_banco_automaticamente(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Garante que /health responda e o startup inicialize o .db se nao existir."""
    auto_db = tmp_path / "auto_init.db"
    monkeypatch.setenv("LABTRACK_DB_PATH", str(auto_db))
    assert not auto_db.exists()

    with TestClient(app) as test_client:
        health = test_client.get("/health")
        assert health.status_code == 200
        assert health.json() == {"status": "ok"}

        lista = test_client.get("/equipamentos")
        assert lista.status_code == 200
        assert lista.json() == []

    assert auto_db.exists()


def test_equipamentos_crud_filtros_e_patrimonio_duplicado(client: TestClient) -> None:
    """Valida CRUD completo de equipamentos, filtro ?status= e conflitos de patrimonio."""
    eq1 = _criar_equipamento(
        client,
        nome="Notebook Dell",
        categoria="Notebook",
        numero_patrimonio="PAT-100",
        status="disponivel",
    )
    eq2 = _criar_equipamento(
        client,
        nome="Projetor Epson",
        categoria="Projetor",
        numero_patrimonio="PAT-200",
        status="manutencao",
    )

    # Nao permite cadastrar ja com status 'emprestado' (400)
    resp_emprestado = client.post(
        "/equipamentos",
        json={
            "nome": "Tablet Samsung",
            "categoria": "Tablet",
            "numero_patrimonio": "PAT-300",
            "status": "emprestado",
        },
    )
    assert resp_emprestado.status_code == 400
    assert "detail" in resp_emprestado.json()

    # Patrimonio duplicado (case-insensitive e com espacos) -> 409
    resp_dup = client.post(
        "/equipamentos",
        json={
            "nome": "Outro Notebook",
            "categoria": "Notebook",
            "numero_patrimonio": "  pat-100  ",
            "status": "disponivel",
        },
    )
    assert resp_dup.status_code == 409
    assert "detail" in resp_dup.json()

    # Listagem completa e filtros por status
    todos = client.get("/equipamentos")
    assert todos.status_code == 200
    assert len(todos.json()) == 2

    disponiveis = client.get("/equipamentos", params={"status": "disponivel"})
    assert disponiveis.status_code == 200
    assert [item["id"] for item in disponiveis.json()] == [eq1["id"]]

    manutencao = client.get("/equipamentos", params={"status": "manutencao"})
    assert manutencao.status_code == 200
    assert [item["id"] for item in manutencao.json()] == [eq2["id"]]

    filtro_invalido = client.get("/equipamentos", params={"status": "descartado"})
    assert filtro_invalido.status_code == 400

    # PUT atualiza dados e alterna disponivel <-> manutencao
    put_ok = client.put(
        f"/equipamentos/{eq1['id']}",
        json={
            "nome": "Notebook Dell Atualizado",
            "categoria": "Notebook",
            "numero_patrimonio": "PAT-101",
            "status": "manutencao",
        },
    )
    assert put_ok.status_code == 200
    assert put_ok.json()["nome"] == "Notebook Dell Atualizado"
    assert put_ok.json()["numero_patrimonio"] == "PAT-101"
    assert put_ok.json()["status"] == "manutencao"

    # PUT voltando para disponivel
    put_volta = client.put(
        f"/equipamentos/{eq1['id']}",
        json={
            "nome": "Notebook Dell Atualizado",
            "categoria": "Notebook",
            "numero_patrimonio": "PAT-101",
            "status": "disponivel",
        },
    )
    assert put_volta.status_code == 200
    assert put_volta.json()["status"] == "disponivel"

    # PUT tentando usar patrimonio de outro equipamento -> 409
    put_dup = client.put(
        f"/equipamentos/{eq1['id']}",
        json={
            "nome": "Notebook Dell Atualizado",
            "categoria": "Notebook",
            "numero_patrimonio": "pat-200",
            "status": "disponivel",
        },
    )
    assert put_dup.status_code == 409

    # PUT tentando mudar manualmente para 'emprestado' -> 400
    put_emprestado = client.put(
        f"/equipamentos/{eq1['id']}",
        json={
            "nome": "Notebook Dell Atualizado",
            "categoria": "Notebook",
            "numero_patrimonio": "PAT-101",
            "status": "emprestado",
        },
    )
    assert put_emprestado.status_code == 400


def test_equipamentos_exclusao_e_protecao_status_emprestado(client: TestClient) -> None:
    """Bloqueia 409 ao excluir item emprestado ou com historico; permite excluir livre."""
    eq_livre = _criar_equipamento(client, numero_patrimonio="PAT-LIVRE")
    eq_uso = _criar_equipamento(client, numero_patrimonio="PAT-USO")
    aluno = _criar_solicitante(client)

    # Exclusao de item livre sem historico -> 200
    del_livre = client.delete(f"/equipamentos/{eq_livre['id']}")
    assert del_livre.status_code == 200
    ids_restantes = [item["id"] for item in client.get("/equipamentos").json()]
    assert eq_livre["id"] not in ids_restantes

    # Empresta eq_uso
    emp = client.post(
        "/emprestimos",
        json={"equipamento_id": eq_uso["id"], "solicitante_id": aluno["id"]},
    )
    assert emp.status_code == 201
    emp_id = emp.json()["id"]

    # Nao permite alterar status manualmente enquanto emprestado -> 409
    put_status = client.put(
        f"/equipamentos/{eq_uso['id']}",
        json={
            "nome": eq_uso["nome"],
            "categoria": eq_uso["categoria"],
            "numero_patrimonio": eq_uso["numero_patrimonio"],
            "status": "disponivel",
        },
    )
    assert put_status.status_code == 409

    # Nao permite excluir equipamento emprestado -> 409
    del_emprestado = client.delete(f"/equipamentos/{eq_uso['id']}")
    assert del_emprestado.status_code == 409

    # Devolve o equipamento e tenta excluir novamente (agora possui historico -> 409)
    dev = client.patch(f"/emprestimos/{emp_id}/devolucao")
    assert dev.status_code == 200

    del_com_historico = client.delete(f"/equipamentos/{eq_uso['id']}")
    assert del_com_historico.status_code == 409

    # Mas permite colocar em manutencao apos devolucao
    inativar = client.put(
        f"/equipamentos/{eq_uso['id']}",
        json={
            "nome": eq_uso["nome"],
            "categoria": eq_uso["categoria"],
            "numero_patrimonio": eq_uso["numero_patrimonio"],
            "status": "manutencao",
        },
    )
    assert inativar.status_code == 200
    assert inativar.json()["status"] == "manutencao"


def test_solicitantes_cadastro_listagem_duplicidade_e_validacao(
    client: TestClient,
) -> None:
    """Valida cadastro, contagem/limite, 409 em matricula/email e 422 em e-mail invalido."""
    aluno = _criar_solicitante(
        client,
        nome="Mariana Silva",
        matricula="2026010",
        email="Mariana.Silva@escola.edu.br",
        tipo="aluno",
    )
    assert aluno["emprestimos_ativos"] == 0
    assert aluno["limite_emprestimos"] == 1
    assert aluno["email"] == "mariana.silva@escola.edu.br"

    prof = _criar_solicitante(
        client,
        nome="Carlos Lima",
        matricula="DOC-010",
        email="carlos.lima@escola.edu.br",
        tipo="professor",
    )
    assert prof["emprestimos_ativos"] == 0
    assert prof["limite_emprestimos"] == 3

    # Listagem e filtros
    assert len(client.get("/solicitantes").json()) == 2
    assert len(client.get("/solicitantes", params={"tipo": "aluno"}).json()) == 1
    assert len(client.get("/solicitantes", params={"tipo": "professor"}).json()) == 1
    assert client.get("/solicitantes", params={"tipo": "visitante"}).status_code == 400

    # Matricula duplicada -> 409
    dup_mat = client.post(
        "/solicitantes",
        json={
            "nome": "Outro Nome",
            "matricula": "2026010",
            "email": "outro@escola.edu.br",
            "tipo": "aluno",
        },
    )
    assert dup_mat.status_code == 409

    # E-mail duplicado (case-insensitive) -> 409
    dup_email = client.post(
        "/solicitantes",
        json={
            "nome": "Outro Nome",
            "matricula": "2026999",
            "email": "CARLOS.LIMA@escola.edu.br",
            "tipo": "professor",
        },
    )
    assert dup_email.status_code == 409

    # E-mail invalido -> 422 com mensagem em portugues em {"detail": ...}
    email_invalido = client.post(
        "/solicitantes",
        json={
            "nome": "Teste Invalido",
            "matricula": "2026888",
            "email": "nao-e-um-email",
            "tipo": "aluno",
        },
    )
    assert email_invalido.status_code == 422
    assert "detail" in email_invalido.json()
    assert "e-mail" in email_invalido.json()["detail"].lower()


def test_emprestimo_regras_1_e_2_disponibilidade_e_devolucao(
    client: TestClient,
) -> None:
    """Valida Regra 1 (bloqueia manutencao/emprestado) e Regra 2 (transicao atomica)."""
    eq_manut = _criar_equipamento(
        client, numero_patrimonio="PAT-MAN", status="manutencao"
    )
    eq_disp = _criar_equipamento(
        client, numero_patrimonio="PAT-DISP", status="disponivel"
    )
    aluno1 = _criar_solicitante(client, matricula="A1", email="a1@escola.edu.br")
    aluno2 = _criar_solicitante(
        client, nome="Ana", matricula="A2", email="a2@escola.edu.br"
    )

    # Bloqueia equipamento em manutencao (409)
    resp_manut = client.post(
        "/emprestimos",
        json={"equipamento_id": eq_manut["id"], "solicitante_id": aluno1["id"]},
    )
    assert resp_manut.status_code == 409

    # Empresta equipamento disponivel (201) -> status vira 'emprestado'
    resp_emp = client.post(
        "/emprestimos",
        json={"equipamento_id": eq_disp["id"], "solicitante_id": aluno1["id"]},
    )
    assert resp_emp.status_code == 201
    dados_emp = resp_emp.json()
    assert dados_emp["equipamento"]["status"] == "emprestado"
    assert dados_emp["situacao"] == "ativo"

    # Outro solicitante tenta pegar equipamento ja emprestado -> 409
    resp_ocupado = client.post(
        "/emprestimos",
        json={"equipamento_id": eq_disp["id"], "solicitante_id": aluno2["id"]},
    )
    assert resp_ocupado.status_code == 409

    # Devolucao -> equipamento volta a ficar 'disponivel'
    resp_dev = client.patch(f"/emprestimos/{dados_emp['id']}/devolucao")
    assert resp_dev.status_code == 200
    assert resp_dev.json()["situacao"] == "devolvido"
    assert resp_dev.json()["data_devolucao"] == date.today().isoformat()
    assert resp_dev.json()["equipamento"]["status"] == "disponivel"

    lista_eq = client.get("/equipamentos", params={"status": "disponivel"}).json()
    assert any(item["id"] == eq_disp["id"] for item in lista_eq)


def test_emprestimo_regra_3_limites_aluno_e_professor(client: TestClient) -> None:
    """Valida limite simultaneo: aluno max 1, professor max 3, liberacao apos devolver."""
    equipamentos = [
        _criar_equipamento(client, numero_patrimonio=f"PAT-L{i}") for i in range(1, 6)
    ]
    aluno = _criar_solicitante(
        client, nome="Aluno Um", matricula="ALU-1", email="alu1@escola.edu.br", tipo="aluno"
    )
    prof = _criar_solicitante(
        client,
        nome="Prof Tres",
        matricula="PRO-1",
        email="pro1@escola.edu.br",
        tipo="professor",
    )

    # Aluno: 1o emprestimo OK, 2o bloqueado (409)
    emp_aluno = client.post(
        "/emprestimos",
        json={"equipamento_id": equipamentos[0]["id"], "solicitante_id": aluno["id"]},
    )
    assert emp_aluno.status_code == 201

    emp_aluno_2 = client.post(
        "/emprestimos",
        json={"equipamento_id": equipamentos[1]["id"], "solicitante_id": aluno["id"]},
    )
    assert emp_aluno_2.status_code == 409

    # Professor: 3 emprestimos simultaneos OK, 4o bloqueado (409)
    empres_prof = []
    for idx in (1, 2, 3):
        resp = client.post(
            "/emprestimos",
            json={
                "equipamento_id": equipamentos[idx]["id"],
                "solicitante_id": prof["id"],
            },
        )
        assert resp.status_code == 201
        empres_prof.append(resp.json()["id"])

    emp_prof_4 = client.post(
        "/emprestimos",
        json={"equipamento_id": equipamentos[4]["id"], "solicitante_id": prof["id"]},
    )
    assert emp_prof_4.status_code == 409

    # Verifica contagem dinamica em GET /solicitantes
    sols = {s["id"]: s for s in client.get("/solicitantes").json()}
    assert sols[aluno["id"]]["emprestimos_ativos"] == 1
    assert sols[prof["id"]]["emprestimos_ativos"] == 3

    # Apos devolver, aluno e professor conseguem emprestar novamente
    assert client.patch(f"/emprestimos/{emp_aluno.json()['id']}/devolucao").status_code == 200
    assert (
        client.post(
            "/emprestimos",
            json={"equipamento_id": equipamentos[4]["id"], "solicitante_id": aluno["id"]},
        ).status_code
        == 201
    )

    assert client.patch(f"/emprestimos/{empres_prof[0]}/devolucao").status_code == 200
    assert (
        client.post(
            "/emprestimos",
            json={"equipamento_id": equipamentos[1]["id"], "solicitante_id": prof["id"]},
        ).status_code
        == 201
    )


def test_emprestimo_regra_4_prazos_automaticos(client: TestClient) -> None:
    """Valida prazo de +2 dias para aluno e +7 dias para professor."""
    eq1 = _criar_equipamento(client, numero_patrimonio="PAT-P1")
    eq2 = _criar_equipamento(client, numero_patrimonio="PAT-P2")
    aluno = _criar_solicitante(
        client, matricula="PA-1", email="pa1@escola.edu.br", tipo="aluno"
    )
    prof = _criar_solicitante(
        client, matricula="PP-1", email="pp1@escola.edu.br", tipo="professor"
    )

    hoje = date.today()

    resp_aluno = client.post(
        "/emprestimos",
        json={"equipamento_id": eq1["id"], "solicitante_id": aluno["id"]},
    ).json()
    assert resp_aluno["data_retirada"] == hoje.isoformat()
    assert resp_aluno["data_prevista_devolucao"] == (hoje + timedelta(days=2)).isoformat()

    resp_prof = client.post(
        "/emprestimos",
        json={"equipamento_id": eq2["id"], "solicitante_id": prof["id"]},
    ).json()
    assert resp_prof["data_retirada"] == hoje.isoformat()
    assert resp_prof["data_prevista_devolucao"] == (hoje + timedelta(days=7)).isoformat()


def test_emprestimo_regra_5_atraso_dinamico_e_filtros(client: TestClient) -> None:
    """Valida calculo em tempo real de situacao 'atrasado', dias_atraso e filtros."""
    eq_atrasado = _criar_equipamento(client, numero_patrimonio="PAT-ATR")
    eq_ativo = _criar_equipamento(client, numero_patrimonio="PAT-ATI")
    eq_devolvido = _criar_equipamento(client, numero_patrimonio="PAT-DEV")

    aluno1 = _criar_solicitante(client, matricula="S1", email="s1@escola.edu.br")
    aluno2 = _criar_solicitante(client, matricula="S2", email="s2@escola.edu.br")
    aluno3 = _criar_solicitante(client, matricula="S3", email="s3@escola.edu.br")

    emp_atrasado = client.post(
        "/emprestimos",
        json={"equipamento_id": eq_atrasado["id"], "solicitante_id": aluno1["id"]},
    ).json()
    emp_ativo = client.post(
        "/emprestimos",
        json={"equipamento_id": eq_ativo["id"], "solicitante_id": aluno2["id"]},
    ).json()
    emp_devolvido = client.post(
        "/emprestimos",
        json={"equipamento_id": eq_devolvido["id"], "solicitante_id": aluno3["id"]},
    ).json()
    assert client.patch(f"/emprestimos/{emp_devolvido['id']}/devolucao").status_code == 200

    # Retroage as datas do emp_atrasado no banco temporario para simular vencimento ha 3 dias
    hoje = date.today()
    conn = get_connection()
    try:
        conn.execute(
            """
            UPDATE emprestimos
            SET data_retirada = ?, data_prevista_devolucao = ?
            WHERE id = ?
            """,
            (
                (hoje - timedelta(days=5)).isoformat(),
                (hoje - timedelta(days=3)).isoformat(),
                emp_atrasado["id"],
            ),
        )
        conn.commit()
    finally:
        conn.close()

    atrasados = client.get("/emprestimos", params={"situacao": "atrasado"}).json()
    assert len(atrasados) == 1
    assert atrasados[0]["id"] == emp_atrasado["id"]
    assert atrasados[0]["situacao"] == "atrasado"
    assert atrasados[0]["dias_atraso"] == 3

    ativos = client.get("/emprestimos", params={"situacao": "ativo"}).json()
    assert [item["id"] for item in ativos] == [emp_ativo["id"]]
    assert ativos[0]["dias_atraso"] == 0

    devolvidos = client.get("/emprestimos", params={"situacao": "devolvido"}).json()
    assert [item["id"] for item in devolvidos] == [emp_devolvido["id"]]
    assert devolvidos[0]["dias_atraso"] == 0

    # Ordem geral: atrasado primeiro, depois ativo, depois devolvido
    todos = client.get("/emprestimos").json()
    assert [item["id"] for item in todos] == [
        emp_atrasado["id"],
        emp_ativo["id"],
        emp_devolvido["id"],
    ]

    assert client.get("/emprestimos", params={"situacao": "invalida"}).status_code == 400


def test_devolucao_idempotencia_retorna_409(client: TestClient) -> None:
    """Segunda tentativa de devolver o mesmo emprestimo deve retornar 409 Conflict."""
    eq = _criar_equipamento(client, numero_patrimonio="PAT-IDEM")
    aluno = _criar_solicitante(client, matricula="IDEM-1", email="idem@escola.edu.br")

    emp = client.post(
        "/emprestimos",
        json={"equipamento_id": eq["id"], "solicitante_id": aluno["id"]},
    ).json()

    primeira = client.patch(f"/emprestimos/{emp['id']}/devolucao")
    assert primeira.status_code == 200

    segunda = client.patch(f"/emprestimos/{emp['id']}/devolucao")
    assert segunda.status_code == 409
    assert "detail" in segunda.json()


def test_erros_404_para_ids_inexistentes(client: TestClient) -> None:
    """Garante 404 Not Found para IDs inexistentes em equipamentos e emprestimos."""
    assert (
        client.put(
            "/equipamentos/9999",
            json={
                "nome": "Inexistente",
                "categoria": "Notebook",
                "numero_patrimonio": "PAT-9999",
                "status": "disponivel",
            },
        ).status_code
        == 404
    )
    assert client.delete("/equipamentos/9999").status_code == 404

    eq = _criar_equipamento(client, numero_patrimonio="PAT-EX")
    sol = _criar_solicitante(client, matricula="EX-1", email="ex1@escola.edu.br")

    assert (
        client.post(
            "/emprestimos",
            json={"equipamento_id": 9999, "solicitante_id": sol["id"]},
        ).status_code
        == 404
    )
    assert (
        client.post(
            "/emprestimos",
            json={"equipamento_id": eq["id"], "solicitante_id": 9999},
        ).status_code
        == 404
    )
    assert client.patch("/emprestimos/9999/devolucao").status_code == 404
