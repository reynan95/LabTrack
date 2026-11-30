import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  PlusCircle,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Alert,
  Button,
  DataTable,
  PageHeader,
  StatCard,
  StatusBadge,
} from '../components/ui';
import { listarEmprestimos, registrarDevolucao } from '../services/api';
import { formatarDataBR, formatarDiasAtraso } from '../utils/formatters';

const SITUACAO_FILTERS = [
  { key: '', label: 'Todos' },
  { key: 'ativo', label: 'Ativos' },
  { key: 'atrasado', label: 'Atrasados' },
  { key: 'devolvido', label: 'Devolvidos' },
];

export default function EmprestimosPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const [emprestimos, setEmprestimos] = useState([]);
  const [todosEmprestimos, setTodosEmprestimos] = useState([]);
  const [situacaoFiltro, setSituacaoFiltro] = useState('');
  const [busca, setBusca] = useState('');
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [returningIds, setReturningIds] = useState(() => new Set());
  const returningIdsRef = useRef(new Set());

  // Captura mensagem de sucesso enviada pelo redirecionamento de NovoEmprestimoPage
  useEffect(() => {
    if (location.state?.successMessage) {
      setFeedback({
        variant: 'success',
        message: location.state.successMessage,
      });
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const carregarDados = useCallback(async (filtroAtual) => {
    setLoading(true);
    setPageError('');
    try {
      const [listaFiltrada, listaCompleta] = await Promise.all([
        listarEmprestimos(filtroAtual),
        filtroAtual ? listarEmprestimos('') : Promise.resolve(null),
      ]);
      setEmprestimos(listaFiltrada);
      setTodosEmprestimos(listaCompleta ?? listaFiltrada);
    } catch (err) {
      setPageError(err.message || 'Não foi possível carregar os empréstimos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregarDados(situacaoFiltro);
  }, [carregarDados, situacaoFiltro]);

  const resumo = useMemo(() => {
    const counts = {
      total: todosEmprestimos.length,
      ativo: 0,
      atrasado: 0,
      devolvido: 0,
    };
    todosEmprestimos.forEach((item) => {
      if (item.situacao in counts) {
        counts[item.situacao] += 1;
      }
    });
    return counts;
  }, [todosEmprestimos]);

  const emprestimosVisiveis = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) {
      return emprestimos;
    }
    return emprestimos.filter(
      (item) =>
        item.equipamento.nome.toLowerCase().includes(termo) ||
        item.equipamento.numero_patrimonio.toLowerCase().includes(termo) ||
        item.solicitante.nome.toLowerCase().includes(termo) ||
        item.solicitante.matricula.toLowerCase().includes(termo)
    );
  }, [emprestimos, busca]);

  const handleRegistrarDevolucao = async (emprestimo) => {
    if (returningIdsRef.current.has(emprestimo.id)) {
      return;
    }
    returningIdsRef.current.add(emprestimo.id);
    setReturningIds(new Set(returningIdsRef.current));
    setPageError('');
    try {
      const atualizado = await registrarDevolucao(emprestimo.id);
      setFeedback({
        variant: 'success',
        message: `Devolução registrada: ${atualizado.equipamento.nome} (${atualizado.equipamento.numero_patrimonio}) voltou para Disponível.`,
      });
      await carregarDados(situacaoFiltro);
    } catch (err) {
      setFeedback({
        variant: 'error',
        message: err.message || 'Não foi possível registrar a devolução.',
      });
    } finally {
      returningIdsRef.current.delete(emprestimo.id);
      setReturningIds(new Set(returningIdsRef.current));
    }
  };

  const columns = [
    {
      key: 'equipamento',
      header: 'Equipamento',
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-ink truncate">{row.equipamento.nome}</p>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-ink-secondary">
            <span
              translate="no"
              className="font-mono font-medium text-ink bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded tabular-nums"
            >
              {row.equipamento.numero_patrimonio}
            </span>
            <span>•</span>
            <span>{row.equipamento.categoria}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'solicitante',
      header: 'Solicitante',
      render: (row) => (
        <div className="min-w-0 space-y-1">
          <p className="font-medium text-ink truncate">{row.solicitante.nome}</p>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={row.solicitante.tipo} />
            <span
              translate="no"
              className="font-mono text-xs text-ink-secondary tabular-nums"
            >
              {row.solicitante.matricula}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'data_retirada',
      header: 'Retirada',
      render: (row) => (
        <span className="font-mono text-xs sm:text-sm text-ink tabular-nums whitespace-nowrap">
          {formatarDataBR(row.data_retirada)}
        </span>
      ),
    },
    {
      key: 'data_prevista_devolucao',
      header: 'Previsão / Devolução',
      render: (row) => (
        <div className="space-y-0.5 whitespace-nowrap">
          <p className="font-mono text-xs sm:text-sm text-ink tabular-nums">
            {formatarDataBR(row.data_prevista_devolucao)}
          </p>
          {row.situacao === 'devolvido' && row.data_devolucao ? (
            <p className="text-xs font-medium text-emerald-700">
              Devolvido em{' '}
              <span className="font-mono tabular-nums">
                {formatarDataBR(row.data_devolucao)}
              </span>
            </p>
          ) : null}
          {row.situacao === 'atrasado' && row.dias_atraso > 0 ? (
            <p className="text-xs font-semibold text-rose-700">
              {formatarDiasAtraso(row.dias_atraso)}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'situacao',
      header: 'Situação',
      render: (row) => (
        <StatusBadge
          status={row.situacao}
          suffix={row.situacao === 'atrasado' && row.dias_atraso > 0 ? `${row.dias_atraso}d` : ''}
        />
      ),
    },
    {
      key: 'acao',
      header: 'Ação',
      align: 'right',
      render: (row) => {
        if (row.situacao === 'devolvido') {
          return (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted whitespace-nowrap">
              <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
              Concluído
            </span>
          );
        }

        const isReturningThis = returningIds.has(row.id);
        return (
          <Button
            variant="secondary"
            size="sm"
            loading={isReturningThis}
            onClick={() => handleRegistrarDevolucao(row)}
            icon={<RotateCcw className="w-3.5 h-3.5" />}
            aria-label={`Registrar devolução de ${row.equipamento.nome}`}
          >
            {isReturningThis ? 'Devolvendo…' : 'Registrar devolução'}
          </Button>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operação Diária"
        title="Empréstimos"
        subtitle="Acompanhe retiradas ativas, devoluções registradas e pendências em atraso em tempo real."
        actions={
          <Button
            onClick={() => navigate('/emprestimos/novo')}
            icon={<PlusCircle className="w-4 h-4" />}
          >
            Novo empréstimo
          </Button>
        }
      />

      {feedback ? (
        <Alert variant={feedback.variant} onClose={() => setFeedback(null)}>
          {feedback.message}
        </Alert>
      ) : null}

      {pageError ? (
        <Alert variant="error" title="Erro ao carregar empréstimos">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <span>{pageError}</span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => carregarDados(situacaoFiltro)}
            >
              Tentar novamente
            </Button>
          </div>
        </Alert>
      ) : null}

      {/* Alerta automatico quando ha emprestimos atrasados */}
      {!loading && resumo.atrasado > 0 ? (
        <Alert
          variant="warning"
          title="Atenção: existem devoluções fora do prazo"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <span>
              {resumo.atrasado === 1
                ? '1 equipamento está com devolução em atraso.'
                : `${resumo.atrasado} equipamentos estão com devolução em atraso.`}
            </span>
            {situacaoFiltro !== 'atrasado' ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSituacaoFiltro('atrasado')}
              >
                Filtrar atrasados
              </Button>
            ) : null}
          </div>
        </Alert>
      ) : null}

      {/* Faixa de 4 indicadores KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total de registros"
          value={resumo.total}
          subtitle="Histórico completo"
          icon={<ClipboardList className="w-4 h-4" />}
        />
        <StatCard
          title="Ativos no prazo"
          value={resumo.ativo}
          subtitle="Dentro da data prevista"
          variant="info"
          icon={<Clock className="w-4 h-4" />}
        />
        <StatCard
          title="Atrasados"
          value={resumo.atrasado}
          subtitle={
            resumo.atrasado > 0 ? 'Devolução pendente vencida' : 'Nenhuma pendência vencida'
          }
          variant={resumo.atrasado > 0 ? 'danger' : 'default'}
          icon={<AlertTriangle className="w-4 h-4" />}
        />
        <StatCard
          title="Devolvidos"
          value={resumo.devolvido}
          subtitle="Baixas concluídas"
          variant="success"
          icon={<CheckCircle2 className="w-4 h-4" />}
        />
      </div>

      {/* Barra de filtros por situacao e busca */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 bg-white border border-slate-200 rounded-xl p-3 shadow-panel">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filtrar empréstimos por situação"
        >
          {SITUACAO_FILTERS.map((filter) => {
            const active = situacaoFiltro === filter.key;
            const count =
              filter.key === '' ? resumo.total : resumo[filter.key] ?? 0;
            const isAtrasadoHighlight = filter.key === 'atrasado' && count > 0 && !active;

            return (
              <button
                key={filter.key || 'todos'}
                type="button"
                aria-pressed={active}
                onClick={() => setSituacaoFiltro(filter.key)}
                className={[
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                  active
                    ? filter.key === 'atrasado'
                      ? 'bg-rose-600 text-white shadow-sm'
                      : 'bg-brand text-white shadow-sm'
                    : isAtrasadoHighlight
                      ? 'bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100'
                      : 'bg-slate-100/80 text-ink-secondary hover:bg-slate-200/70 hover:text-ink',
                ].join(' ')}
              >
                <span>{filter.label}</span>
                <span
                  className={[
                    'font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded-full',
                    active
                      ? filter.key === 'atrasado'
                        ? 'bg-white text-rose-700 font-semibold'
                        : 'bg-white text-brand font-semibold'
                      : isAtrasadoHighlight
                        ? 'bg-white text-rose-700 border border-rose-200'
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
            name="busca-emprestimo"
            aria-label="Buscar por equipamento, patrimônio, solicitante ou matrícula"
            placeholder="Buscar equipamento, patrimônio ou nome…"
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

      {/* Tabela de emprestimos */}
      <DataTable
        columns={columns}
        data={emprestimosVisiveis}
        loading={loading}
        getRowClassName={(row) =>
          row.situacao === 'atrasado'
            ? 'bg-rose-50/70 hover:bg-rose-50 shadow-[inset_4px_0_0_#f43f5e]'
            : ''
        }
        emptyTitle={
          busca
            ? 'Nenhum empréstimo corresponde à busca'
            : 'Nenhum empréstimo encontrado'
        }
        emptyDescription={
          busca
            ? 'Tente buscar outro nome, matrícula ou patrimônio.'
            : situacaoFiltro
              ? 'Não há registros na situação selecionada.'
              : 'Registre o primeiro empréstimo de equipamento do laboratório.'
        }
        emptyAction={
          busca || situacaoFiltro ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setBusca('');
                setSituacaoFiltro('');
              }}
            >
              Limpar filtros
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={() => navigate('/emprestimos/novo')}
              icon={<PlusCircle className="w-4 h-4" />}
            >
              Novo empréstimo
            </Button>
          )
        }
      />
    </div>
  );
}
