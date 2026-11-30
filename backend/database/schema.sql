-- ============================================================================
-- LabTrack - Esquema do Banco de Dados SQLite
-- ============================================================================
-- Ativa validacao de integridade referencial para todas as chaves estrangeiras.
PRAGMA foreign_keys = ON;

-- ----------------------------------------------------------------------------
-- Tabela: equipamentos
-- Armazena os itens do laboratorio escolar e seu estado operacional atual.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS equipamentos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    categoria TEXT NOT NULL,
    numero_patrimonio TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'disponivel'
        CHECK (status IN ('disponivel', 'emprestado', 'manutencao')),
    criado_em TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- ----------------------------------------------------------------------------
-- Tabela: solicitantes
-- Armazena alunos e professores autorizados a retirar equipamentos.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS solicitantes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    matricula TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    tipo TEXT NOT NULL CHECK (tipo IN ('aluno', 'professor')),
    criado_em TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- ----------------------------------------------------------------------------
-- Tabela: emprestimos
-- Registra retiradas, prazos previstos e devolucoes (YYYY-MM-DD).
-- ON DELETE RESTRICT preserva o historico impedindo exclusao de registros vinculados.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS emprestimos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    equipamento_id INTEGER NOT NULL,
    solicitante_id INTEGER NOT NULL,
    data_retirada TEXT NOT NULL,
    data_prevista_devolucao TEXT NOT NULL,
    data_devolucao TEXT,
    FOREIGN KEY (equipamento_id) REFERENCES equipamentos(id) ON DELETE RESTRICT,
    FOREIGN KEY (solicitante_id) REFERENCES solicitantes(id) ON DELETE RESTRICT
);

-- ----------------------------------------------------------------------------
-- Indices de consulta frequente (filtros de disponibilidade e pendencias)
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_equipamentos_status
    ON equipamentos(status);

CREATE INDEX IF NOT EXISTS idx_emprestimos_equipamento_id
    ON emprestimos(equipamento_id);

CREATE INDEX IF NOT EXISTS idx_emprestimos_solicitante_id
    ON emprestimos(solicitante_id);

CREATE INDEX IF NOT EXISTS idx_emprestimos_data_devolucao
    ON emprestimos(data_devolucao);
