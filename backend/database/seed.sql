-- ============================================================================
-- LabTrack - Dados Iniciais (Seed) para Laboratorio Escolar de Informatica
-- ============================================================================
-- Mantem consistencia estrita entre equipamentos 'emprestado' e emprestimos
-- em aberto (data_devolucao IS NULL), usando datas relativas em tempo local.
PRAGMA foreign_keys = ON;

-- ----------------------------------------------------------------------------
-- 1. Equipamentos (8 itens):
--    - 4 'disponivel' (2 com historico ja devolvido + 2 sem nenhum historico)
--    - 3 'emprestado' (correspondendo exatamente aos 3 emprestimos em aberto)
--    - 1 'manutencao'
-- ----------------------------------------------------------------------------
INSERT INTO equipamentos (nome, categoria, numero_patrimonio, status) VALUES
    ('Notebook Dell Latitude 3440', 'Notebook', 'LAB-NB-001', 'disponivel'),
    ('Notebook Lenovo ThinkPad E14', 'Notebook', 'LAB-NB-002', 'emprestado'),
    ('Projetor Epson PowerLite E20', 'Projetor', 'LAB-PRJ-001', 'emprestado'),
    ('Kit Arduino Uno R3 Completo', 'Kit Arduino', 'LAB-ARD-001', 'emprestado'),
    ('Kit Arduino Uno R3 Completo', 'Kit Arduino', 'LAB-ARD-002', 'disponivel'),
    ('Tablet Samsung Galaxy Tab S6 Lite', 'Tablet', 'LAB-TAB-001', 'disponivel'),
    ('Multímetro Digital Minipa ET-1002', 'Multímetro Digital', 'LAB-MUL-001', 'disponivel'),
    ('Projetor BenQ MS560', 'Projetor', 'LAB-PRJ-002', 'manutencao');

-- ----------------------------------------------------------------------------
-- 2. Solicitantes (5 registros: 3 alunos e 2 professores)
-- ----------------------------------------------------------------------------
INSERT INTO solicitantes (nome, matricula, email, tipo) VALUES
    ('Lucas Mendes Ferreira', '20260101', 'lucas.ferreira@escola.edu.br', 'aluno'),
    ('Mariana Costa Silva', '20260102', 'mariana.silva@escola.edu.br', 'aluno'),
    ('Rafael Oliveira Santos', '20260103', 'rafael.santos@escola.edu.br', 'aluno'),
    ('Prof. Carlos Eduardo Lima', 'DOC-0041', 'carlos.lima@escola.edu.br', 'professor'),
    ('Profa. Ana Paula Rocha', 'DOC-0042', 'ana.rocha@escola.edu.br', 'professor');

-- ----------------------------------------------------------------------------
-- 3. Emprestimos (5 registros):
--    - 1 ativo em dia (aluno: retirada hoje, prevista +2 dias)
--    - 1 ativo em dia (professor: retirada ontem, prevista +6 dias)
--    - 1 atrasado (aluno: retirada -5 dias, prevista -3 dias)
--    - 2 devolvidos (datas passadas, com equipamentos hoje 'disponivel')
-- ----------------------------------------------------------------------------
INSERT INTO emprestimos (
    equipamento_id,
    solicitante_id,
    data_retirada,
    data_prevista_devolucao,
    data_devolucao
) VALUES
    -- Emprestimo 1: Ativo (em dia) - Aluno Lucas / LAB-NB-002 ('emprestado')
    (
        (SELECT id FROM equipamentos WHERE numero_patrimonio = 'LAB-NB-002'),
        (SELECT id FROM solicitantes WHERE matricula = '20260101'),
        date('now', 'localtime'),
        date('now', 'localtime', '+2 days'),
        NULL
    ),
    -- Emprestimo 2: Ativo (em dia) - Prof. Carlos / LAB-PRJ-001 ('emprestado')
    (
        (SELECT id FROM equipamentos WHERE numero_patrimonio = 'LAB-PRJ-001'),
        (SELECT id FROM solicitantes WHERE matricula = 'DOC-0041'),
        date('now', 'localtime', '-1 day'),
        date('now', 'localtime', '+6 days'),
        NULL
    ),
    -- Emprestimo 3: Atrasado - Aluna Mariana / LAB-ARD-001 ('emprestado')
    (
        (SELECT id FROM equipamentos WHERE numero_patrimonio = 'LAB-ARD-001'),
        (SELECT id FROM solicitantes WHERE matricula = '20260102'),
        date('now', 'localtime', '-5 days'),
        date('now', 'localtime', '-3 days'),
        NULL
    ),
    -- Emprestimo 4: Devolvido no passado - Aluno Rafael / LAB-NB-001 ('disponivel')
    (
        (SELECT id FROM equipamentos WHERE numero_patrimonio = 'LAB-NB-001'),
        (SELECT id FROM solicitantes WHERE matricula = '20260103'),
        date('now', 'localtime', '-12 days'),
        date('now', 'localtime', '-10 days'),
        date('now', 'localtime', '-10 days')
    ),
    -- Emprestimo 5: Devolvido no passado - Profa. Ana Paula / LAB-ARD-002 ('disponivel')
    (
        (SELECT id FROM equipamentos WHERE numero_patrimonio = 'LAB-ARD-002'),
        (SELECT id FROM solicitantes WHERE matricula = 'DOC-0042'),
        date('now', 'localtime', '-10 days'),
        date('now', 'localtime', '-3 days'),
        date('now', 'localtime', '-5 days')
    );
