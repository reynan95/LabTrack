import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Search, UserPlus, X } from 'lucide-react';
import {
  Alert,
  Button,
  DataTable,
  InputField,
  Modal,
  PageHeader,
  SelectField,
  StatusBadge,
} from '../components/ui';
import { criarSolicitante, listarSolicitantes } from '../services/api';

const TIPO_FILTERS = [
  { key: '', label: 'Todos' },
  { key: 'aluno', label: 'Alunos' },
  { key: 'professor', label: 'Professores' },
];

const INITIAL_FORM = {
  nome: '',
  matricula: '',
  email: '',
  tipo: 'aluno',
};

export default function SolicitantesPage() {
  const [solicitantes, setSolicitantes] = useState([]);
  const [todosSolicitantes, setTodosSolicitantes] = useState([]);
  const [tipoFiltro, setTipoFiltro] = useState('');
  const [busca, setBusca] = useState('');
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [feedback, setFeedback] = useState(null);

  // Modal de cadastro
  const [formOpen, setFormOpen] = useState(false);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');
  const savingRef = useRef(false);

  const carregarDados = useCallback(async (filtroAtual) => {
    setLoading(true);
    setPageError('');
    try {
      const [listaFiltrada, listaCompleta] = await Promise.all([
        listarSolicitantes(filtroAtual),
        filtroAtual ? listarSolicitantes('') : Promise.resolve(null),
      ]);
      setSolicitantes(listaFiltrada);
      setTodosSolicitantes(listaCompleta ?? listaFiltrada);
    } catch (err) {
      setPageError(err.message || 'Não foi possível carregar os solicitantes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregarDados(tipoFiltro);
  }, [carregarDados, tipoFiltro]);

  const contadores = useMemo(() => {
    const counts = { total: todosSolicitantes.length, aluno: 0, professor: 0 };
    todosSolicitantes.forEach((item) => {
      if (item.tipo in counts) {
        counts[item.tipo] += 1;
      }
    });
    return counts;
  }, [todosSolicitantes]);

  const solicitantesVisiveis = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) {
      return solicitantes;
    }
    return solicitantes.filter(
      (item) =>
        item.nome.toLowerCase().includes(termo) ||
        item.matricula.toLowerCase().includes(termo) ||
        item.email.toLowerCase().includes(termo)
    );
  }, [solicitantes, busca]);

  const abrirModalCadastro = () => {
    setFormData(INITIAL_FORM);
    setModalError('');
    setFormOpen(true);
  };

  const fecharModalCadastro = () => {
    if (saving) {
      return;
    }
    setFormOpen(false);
    setModalError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (savingRef.current) {
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setModalError('');

    try {
      const criado = await criarSolicitante({
        nome: formData.nome.trim(),
        matricula: formData.matricula.trim(),
        email: formData.email.trim(),
        tipo: formData.tipo,
      });
      setFormOpen(false);
      setFeedback({
        variant: 'success',
        message: `Solicitante "${criado.nome}" (${criado.matricula}) cadastrado com sucesso.`,
      });
      await carregarDados(tipoFiltro);
    } catch (err) {
      setModalError(err.message || 'Não foi possível cadastrar o solicitante.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'matricula',
      header: 'Matrícula',
      render: (row) => (
        <span
          translate="no"
          className="inline-flex items-center px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 font-mono text-xs font-medium text-ink tabular-nums"
        >
          {row.matricula}
        </span>
      ),
    },
    {
      key: 'nome',
      header: 'Solicitante',
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-ink truncate">{row.nome}</p>
          <p className="text-xs text-ink-secondary truncate mt-0.5">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'tipo',
      header: 'Perfil',
      render: (row) => <StatusBadge status={row.tipo} />,
    },
    {
      key: 'emprestimos_ativos',
      header: 'Empréstimos ativos',
      render: (row) => {
        const limiteAtingido = row.emprestimos_ativos >= row.limite_emprestimos;
        const possuiAtivos = row.emprestimos_ativos > 0;

        return (
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={[
                'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono font-medium tabular-nums border',
                limiteAtingido
                  ? 'bg-rose-50 text-rose-800 border-rose-200'
                  : possuiAtivos
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-slate-100 text-ink-secondary border-slate-200',
              ].join(' ')}
            >
              {row.emprestimos_ativos} / {row.limite_emprestimos}
              {limiteAtingido ? ' — Limite atingido' : ''}
            </span>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Comunidade Escolar"
        title="Solicitantes"
        subtitle="Aluno: máx. 1 ativo (prazo de 2 dias) • Professor: máx. 3 ativos (prazo de 7 dias)."
        actions={
          <Button onClick={abrirModalCadastro} icon={<Plus className="w-4 h-4" />}>
            Novo solicitante
          </Button>
        }
      />

      {feedback ? (
        <Alert variant={feedback.variant} onClose={() => setFeedback(null)}>
          {feedback.message}
        </Alert>
      ) : null}

      {pageError ? (
        <Alert variant="error" title="Erro ao carregar solicitantes">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <span>{pageError}</span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => carregarDados(tipoFiltro)}
            >
              Tentar novamente
            </Button>
          </div>
        </Alert>
      ) : null}

      {/* Barra de filtros por tipo e busca */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 bg-white border border-slate-200 rounded-xl p-3 shadow-panel">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filtrar solicitantes por perfil"
        >
          {TIPO_FILTERS.map((filter) => {
            const active = tipoFiltro === filter.key;
            const count =
              filter.key === '' ? contadores.total : contadores[filter.key] ?? 0;
            return (
              <button
                key={filter.key || 'todos'}
                type="button"
                aria-pressed={active}
                onClick={() => setTipoFiltro(filter.key)}
                className={[
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                  active
                    ? 'bg-brand text-white shadow-sm'
                    : 'bg-slate-100/80 text-ink-secondary hover:bg-slate-200/70 hover:text-ink',
                ].join(' ')}
              >
                <span>{filter.label}</span>
                <span
                  className={[
                    'font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded-full',
                    active
                      ? 'bg-white text-brand font-semibold'
                      : 'bg-white text-ink-muted border border-slate-200',
                  ].join(' ')}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            name="busca-solicitante"
            aria-label="Buscar solicitante por nome, matrícula ou e-mail"
            placeholder="Buscar nome, matrícula ou e-mail…"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            autoComplete="off"
            className="w-full h-9 pl-9 pr-8 text-sm bg-white text-ink border border-slate-300 rounded-lg placeholder:text-slate-400 hover:border-slate-400 focus:border-brand transition-colors"
          />
          {busca ? (
            <button
              type="button"
              onClick={() => setBusca('')}
              aria-label="Limpar busca"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-ink-muted hover:text-ink"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Tabela de solicitantes */}
      <DataTable
        columns={columns}
        data={solicitantesVisiveis}
        loading={loading}
        emptyTitle={
          busca
            ? 'Nenhum solicitante corresponde à busca'
            : 'Nenhum solicitante encontrado'
        }
        emptyDescription={
          busca
            ? 'Tente outro termo ou limpe os filtros ativos.'
            : tipoFiltro
              ? 'Não há solicitantes cadastrados neste perfil.'
              : 'Cadastre alunos ou professores para registrar retiradas de equipamentos.'
        }
        emptyAction={
          busca || tipoFiltro ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setBusca('');
                setTipoFiltro('');
              }}
            >
              Limpar filtros
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={abrirModalCadastro}
              icon={<UserPlus className="w-4 h-4" />}
            >
              Novo solicitante
            </Button>
          )
        }
      />

      {/* Modal de Cadastro */}
      <Modal
        open={formOpen}
        onClose={fecharModalCadastro}
        closeOnBackdrop={!saving}
        title="Novo solicitante"
        subtitle="Cadastre um aluno ou professor autorizado a retirar equipamentos."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={fecharModalCadastro}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="solicitante-form"
              loading={saving}
            >
              {saving ? 'Cadastrando…' : 'Cadastrar solicitante'}
            </Button>
          </>
        }
      >
        <form id="solicitante-form" onSubmit={handleSubmit} noValidate className="space-y-4">
          {modalError ? (
            <Alert variant="error" title="Não foi possível cadastrar">
              {modalError}
            </Alert>
          ) : null}

          <InputField
            label="Nome completo"
            name="nome"
            required
            autoComplete="off"
            placeholder="Ex.: Mariana Costa Silva…"
            value={formData.nome}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, nome: e.target.value }))
            }
          />

          <InputField
            label="Matrícula"
            name="matricula"
            required
            spellCheck={false}
            autoComplete="off"
            inputClassName="font-mono"
            placeholder="Ex.: 20260105 ou DOC-0045…"
            value={formData.matricula}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, matricula: e.target.value }))
            }
            helperText="Identificador único do aluno ou docente na instituição."
          />

          <InputField
            label="E-mail institucional"
            name="email"
            type="email"
            required
            spellCheck={false}
            autoComplete="off"
            placeholder="Ex.: nome@escola.edu.br…"
            value={formData.email}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, email: e.target.value }))
            }
          />

          <SelectField
            label="Tipo de solicitante"
            name="tipo"
            required
            value={formData.tipo}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, tipo: e.target.value }))
            }
            helperText="Define automaticamente o limite de itens simultâneos e o prazo de devolução."
            options={[
              { value: 'aluno', label: 'Aluno (máx. 1 ativo • prazo 2 dias)' },
              { value: 'professor', label: 'Professor (máx. 3 ativos • prazo 7 dias)' },
            ]}
          />
        </form>
      </Modal>
    </div>
  );
}
