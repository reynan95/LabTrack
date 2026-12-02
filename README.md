# LabTrack — Controle de Empréstimos de Equipamentos

Sistema full stack para gerenciamento de inventário, solicitantes e empréstimos de equipamentos em um laboratório escolar de informática, com regras de negócio aplicadas integralmente no back-end, banco SQLite relacional e interface web operacional em React.

---

## Demonstração em Vídeo

https://github.com/user-attachments/assets/bab463ad-aa71-4c4c-b2a3-e81ea32dcd86


## 1. Visão Geral

O **LabTrack** resolve o controle diário de retirada e devolução de notebooks, projetores, tablets, kits Arduino e instrumentos de laboratório, evitando conflitos de disponibilidade, acúmulo fora do limite por perfil e perda de rastreabilidade de atrasos.

### Funcionalidades entregues

- **Painel de Empréstimos (`/emprestimos`):** indicadores em tempo real (total, ativos no prazo, atrasados e devolvidos), alerta automático quando há pendências vencidas, filtros por situação (`Ativos`, `Atrasados`, `Devolvidos`, `Todos`), busca rápida, destaque visual em vermelho nas linhas em atraso com contagem de dias e registro de devolução em um clique.
- **Novo Empréstimo (`/emprestimos/novo`):** listagem exclusiva de equipamentos disponíveis (`status = 'disponivel'`), seletor de solicitantes com cota em aberto (`ativos / limite`), card lateral de pré-visualização automática de prazo (`2 dias` para aluno, `7 dias` para professor) e bloqueio explícito via API caso o limite seja excedido.
- **Inventário de Equipamentos (`/equipamentos`):** cadastro, edição, alternância entre `disponivel` e `manutencao`, filtros por status, busca client-side, proteção contra alteração manual de status para/de `emprestado` e bloqueio de exclusão para itens emprestados ou com histórico.
- **Cadastro de Solicitantes (`/solicitantes`):** registro de alunos e professores com validação de e-mail, unicidade de matrícula/e-mail, filtro por perfil e indicador visual de limite simultâneo atingido.

---

## 2. Tecnologias Utilizadas

| Camada | Tecnologias |
| :--- | :--- |
| **Back-end** | Python 3.11+, FastAPI `0.115.6`, Uvicorn `0.32.1`, Pydantic v2 (`2.10.3` com `EmailStr`), SQLite (`sqlite3` nativo), Pytest `8.3.4`, HTTPX `0.28.1` |
| **Front-end** | React `18.3.1`, Vite `6.0.3`, React Router `6.28.0`, Tailwind CSS `3.4.17`, Lucide React `0.468.0` |

> **Nota técnica:** O back-end foi desenvolvido em **Python (FastAPI)** conforme alinhado na etapa de entrevista.

---

## 3. Estrutura do Projeto

```text
LabTrack/
├── .gitignore
├── README.md
├── backend/
│   ├── requirements.txt
│   ├── app/
│   │   ├── __init__.py
│   │   ├── database.py                 # Conexão SQLite, PRAGMA foreign_keys e init_db()
│   │   ├── errors.py                   # Exceções de domínio e handlers padronizados (400/404/409/422)
│   │   ├── main.py                     # Instância FastAPI, CORS, lifespan e GET /health
│   │   ├── schemas.py                  # Contratos Pydantic v2 (entrada e saída)
│   │   ├── routers/
│   │   │   ├── equipamentos.py
│   │   │   ├── solicitantes.py
│   │   │   └── emprestimos.py
│   │   └── services/
│   │       ├── equipamentos_service.py
│   │       ├── solicitantes_service.py
│   │       └── emprestimos_service.py
│   ├── database/
│   │   ├── schema.sql                  # DDL com chaves estrangeiras, CHECK constraints e índices
│   │   └── seed.sql                    # Dados iniciais com datas relativas em tempo local
│   └── tests/
│       └── test_api.py                 # 10 testes de integração isolados em tmp_path
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx                     # Roteamento principal (/emprestimos, /emprestimos/novo, /equipamentos, /solicitantes)
│       ├── main.jsx
│       ├── index.css                   # Tokens CSS e estilos base
│       ├── services/
│       │   └── api.js                  # Cliente fetch centralizado com ApiError
│       ├── utils/
│       │   └── formatters.js           # Formatação DD/MM/YYYY sem viés de fuso horário
│       ├── components/
│       │   ├── layout/AppLayout.jsx    # Sidebar fixa desktop + drawer responsivo mobile
│       │   └── ui/                     # Alert, Button, DataTable, FormField, Modal, PageHeader, StatCard, StatusBadge
│       └── pages/
│           ├── EmprestimosPage.jsx
│           ├── NovoEmprestimoPage.jsx
│           ├── EquipamentosPage.jsx
│           └── SolicitantesPage.jsx
└── scripts/                            # Automação para Prompt de Comando clássico (cmd.exe)
    ├── setup_backend.bat
    ├── setup_frontend.bat
    ├── reset_db.bat
    ├── run_backend.bat
    ├── run_frontend.bat
    ├── build_frontend.bat
    ├── run_tests.bat
    └── start_all.bat
```

---

## 4. Como Rodar o Projeto Passo a Passo

### Pré-requisitos

- **Python 3.11+** (com `venv` e `pip`)
- **Node.js 18+** (com `npm`)

### Opção A — Execução rápida no Windows (`cmd.exe`)

Abra o **Prompt de Comando (`cmd.exe`)** na raiz do repositório e execute:

```bat
scripts\setup_backend.bat
scripts\setup_frontend.bat
scripts\start_all.bat
```

Scripts auxiliares disponíveis em `scripts\`:

- `scripts\run_tests.bat` — executa a suíte de testes automatizados (`pytest -v`).
- `scripts\reset_db.bat` — recria o banco SQLite limpo aplicando `schema.sql` e `seed.sql`.
- `scripts\build_frontend.bat` — gera o bundle de produção do front-end em `frontend\dist`.

### Opção B — Execução manual (Windows `cmd.exe` / Linux / macOS)

#### 1. Back-end (FastAPI + SQLite)

No **Windows (`cmd.exe`)**:

```bat
cd backend
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -m app.database --reset --seed
.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

No **Linux / macOS**:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m app.database --reset --seed
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

#### 2. Front-end (React + Vite)

Em outro terminal, na raiz do projeto:

```bat
cd frontend
npm install
npm run dev
```

### URLs da aplicação

- **Front-end Web:** `http://127.0.0.1:5173`
- **API REST:** `http://127.0.0.1:8000`
- **Documentação interativa (Swagger / OpenAPI):** `http://127.0.0.1:8000/docs`

---

## 5. Endpoints da API REST

| Método | Rota | Filtros / Payload | Códigos HTTP | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/health` | — | `200` | Verificação de disponibilidade da API. |
| `GET` | `/equipamentos` | `?status=disponivel\|emprestado\|manutencao` | `200`, `400` | Lista equipamentos ordenados por `id DESC`. |
| `POST` | `/equipamentos` | `{ nome, categoria, numero_patrimonio, status? }` | `201`, `400`, `409`, `422` | Cadastra equipamento (bloqueia `status='emprestado'` e patrimônio duplicado). |
| `PUT` | `/equipamentos/{id}` | `{ nome, categoria, numero_patrimonio, status? }` | `200`, `400`, `404`, `409`, `422` | Atualiza cadastro/status permitido (`disponivel` ↔ `manutencao`). |
| `DELETE` | `/equipamentos/{id}` | — | `200`, `404`, `409` | Exclui equipamento livre e sem histórico de empréstimos. |
| `GET` | `/solicitantes` | `?tipo=aluno\|professor` | `200`, `400` | Lista solicitantes com `emprestimos_ativos` e `limite_emprestimos`. |
| `POST` | `/solicitantes` | `{ nome, matricula, email, tipo }` | `201`, `409`, `422` | Cadastra aluno ou professor validando matrícula e e-mail únicos. |
| `GET` | `/emprestimos` | `?situacao=ativo\|atrasado\|devolvido` | `200`, `400` | Lista empréstimos com `situacao` e `dias_atraso` calculados em tempo real. |
| `POST` | `/emprestimos` | `{ equipamento_id, solicitante_id }` | `201`, `404`, `409`, `422` | Registra retirada validando disponibilidade, limite simultâneo e prazo. |
| `PATCH` | `/emprestimos/{id}/devolucao` | — | `200`, `404`, `409` | Registra devolução protegida contra devolução duplicada (retorna `409 Conflict` se o empréstimo já foi devolvido) e libera o equipamento atomicamente. |

> O cliente HTTP do front-end (`frontend/src/services/api.js`) trata respostas `200`, `201` e `204 No Content`, além de extrair automaticamente o campo `detail` em erros `400`, `404`, `409` e `422`.

---

## 6. Regras de Negócio e Decisões Técnicas

1. **Arquitetura em camadas (`routers` → `services` → `SQLite`):** os routers cuidam exclusivamente de entrada HTTP, query params e injeção da conexão via `Depends(get_db)`. Todas as regras de negócio (disponibilidade, limites, prazos, unicidade, proteção de histórico e transações) estão concentradas em `backend/app/services/`.
2. **Transações atômicas com `BEGIN IMMEDIATE`:** em `emprestimos_service.py`, tanto `create_emprestimo` quanto `registrar_devolucao` abrem transação imediata no SQLite antes de validar estado e gravar a alteração conjunta em `emprestimos` e `equipamentos.status`, evitando condições de corrida e inconsistências parciais via `commit()`/`rollback()`.
3. **Cálculo dinâmico de atraso e seed temporalmente estável:** `situacao` (`ativo`, `atrasado`, `devolvido`) e `dias_atraso` são calculados em tempo real na leitura comparando `data_prevista_devolucao` com `date.today()` no servidor, dispensando cron jobs. No `backend/database/seed.sql`, todas as datas utilizam `date('now', 'localtime', ...)` para garantir 1 empréstimo atrasado, 2 ativos e 2 devolvidos coerentes em qualquer dia em que o sistema for avaliado.
4. **Integridade referencial e de ciclo de vida:** `PRAGMA foreign_keys = ON` com `ON DELETE RESTRICT` preserva o histórico de retiradas, bloqueando com `409 Conflict` a exclusão de equipamentos emprestados ou já utilizados em empréstimos anteriores. Além disso, `equipamentos_service.py` impede cadastro inicial como `emprestado` (`400`) e alteração manual de status de/para `emprestado` (`409` / `400`).
5. **Contratos Pydantic v2 e erros em português:** `schemas.py` aplica `str_strip_whitespace=True`, validação de strings não vazias, `EmailStr` e `Literal` para enums. O módulo `errors.py` converte exceções de domínio (`BadRequestError`, `NotFoundError`, `ConflictError`), erros de validação `422` do Pydantic e violações de integridade para `{"detail": "..."}` legível em português.
6. **Front-end componentizado e resiliente:** reutilização de componentes em `frontend/src/components/ui/` (`DataTable`, `Modal`, `StatusBadge`, `FormField`, `Button`, `Alert`, `StatCard`, `PageHeader`), formatação de datas ISO `YYYY-MM-DD` por split de string em `formatters.js` (sem bug de deslocamento UTC de `new Date()`), guarda contra duplo submit em `NovoEmprestimoPage.jsx` e recarregamento silencioso em background no `catch` de erro `409` para preservar o formulário e o alerta de erro visível na tela.

---

## 7. Testes Automatizados e Validação

### Suíte de integração do back-end (`backend/tests/test_api.py`)

A suíte utiliza `pytest` + `fastapi.testclient.TestClient` com banco SQLite temporário por teste (`tmp_path` via `LABTRACK_DB_PATH`), garantindo que o banco local `backend/data/labtrack.db` nunca seja alterado durante os testes. Os **10 casos automatizados** cobrem:

1. `test_health_e_lifespan_cria_banco_automaticamente` — resposta de `/health` e criação automática do `.db` no startup.
2. `test_equipamentos_crud_filtros_e_patrimonio_duplicado` — CRUD completo, `?status=`, erro `400` em filtro/status inválido e `409` em patrimônio duplicado (`POST` e `PUT`).
3. `test_equipamentos_exclusao_e_protecao_status_emprestado` — bloqueio `409` ao excluir equipamento emprestado ou com histórico e sucesso ao excluir item livre.
4. `test_solicitantes_cadastro_listagem_duplicidade_e_validacao` — cadastro, filtros por `tipo`, `409` em matrícula/e-mail duplicado e `422` em e-mail inválido.
5. `test_emprestimo_regras_1_e_2_disponibilidade_e_devolucao` — bloqueio de item em manutenção/emprestado (`409`) e transição atômica `disponivel` ↔ `emprestado`.
6. `test_emprestimo_regra_3_limites_aluno_e_professor` — limite simultâneo de 1 para aluno e 3 para professor, liberando nova retirada após devolução.
7. `test_emprestimo_regra_4_prazos_automaticos` — cálculo automático de `+2` dias (aluno) e `+7` dias (professor).
8. `test_emprestimo_regra_5_atraso_dinamico_e_filtros` — cálculo dinâmico de `atrasado`, `dias_atraso`, ordenação operacional e filtros `?situacao=`.
9. `test_devolucao_idempotencia_retorna_409` — bloqueio `409` ao tentar devolver duas vezes o mesmo empréstimo.
10. `test_erros_404_para_ids_inexistentes` — `404 Not Found` para IDs inexistentes em `PUT`/`DELETE` de equipamento, `POST` de empréstimo e `PATCH` de devolução.

Para executar via `cmd.exe`:

```bat
scripts\run_tests.bat
```

Ou manualmente dentro de `backend/`:

```bash
pytest -v
```

### Validação End-to-End (E2E) no navegador

As 4 telas (`/emprestimos`, `/emprestimos/novo`, `/equipamentos`, `/solicitantes`) foram validadas ponta a ponta no DOM real em execução conjunta com a API FastAPI, cobrindo destaque visual de atrasos, bloqueio `409` no limite de aluno, fluxo completo de devolução e nova retirada, CRUD e bloqueios de equipamentos, validações de solicitantes, responsividade mobile (`390x844` com drawer e rolagem horizontal de tabelas) e ausência de erros no console do navegador.

---

## 8. Possíveis Evoluções Futuras

- **Autenticação e perfis de operador:** login para técnicos/monitores do laboratório com registro de quem efetuou cada retirada e devolução.
- **Paginação e ordenação server-side:** suporte a `limit`/`offset` e busca textual no back-end para inventários com milhares de itens.
- **Histórico detalhado por equipamento e solicitante:** visão dedicada com linha do tempo de empréstimos, manutenções e observações de estado físico.
- **Exportação de relatórios em CSV:** download direto da listagem filtrada de empréstimos e pendências em atraso para controle administrativo.
