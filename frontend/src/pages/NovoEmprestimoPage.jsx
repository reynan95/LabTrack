import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, CalendarClock, CheckCircle2, Laptop, UserCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Alert,
  Button,
  PageHeader,
  SelectField,
  StatusBadge,
} from '../components/ui';
import {
  criarEmprestimo,
  listarEquipamentos,
  listarSolicitantes,
} from '../services/api';
import {
  calcularPreviaDevolucaoBR,
  formatarDataBR,
} from '../utils/formatters';

function obterHojeBR() {
  const agora = new Date();
  const dia = String(agora.getDate()).padStart(2, '0');
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const ano = agora.getFullYear();
  return `${dia}/${mes}/${ano}`;
}

export default function NovoEmprestimoPage() {
  const navigate = useNavigate();

  const [equipamentosDisponiveis, setEquipamentosDisponiveis] = useState([]);
  const [solicitantes, setSolicitantes] = useState([]);
  const [loadingDados, setLoadingDados] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [solicitanteId, setSolicitanteId] = useState('');
  const [equipamentoId, setEquipamentoId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const errorAlertRef = useRef(null);
  const submittingRef = useRef(false);

  const carregarOpcoes = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoadingDados(true);
      setLoadError('');
    }
    try {
      const [eqDisponiveis, listaSolicitantes] = await Promise.all([
        listarEquipamentos('disponivel'),
        listarSolicitantes(),
      ]);
      setEquipamentosDisponiveis(eqDisponiveis);
      setEquipamentoId((currentId) => {
        if (!currentId) {
          return currentId;
        }
        const stillAvailable = eqDisponiveis.some(
          (eq) => String(eq.id) === String(currentId)
        );
        return stillAvailable ? currentId : '';
      });
      setSolicitantes(listaSolicitantes);
    } catch (err) {
      if (!silent) {
        setLoadError(
          err.message || 'Não foi possível carregar equipamentos e solicitantes.'
        );
      }
    } finally {
      if (!silent) {
        setLoadingDados(false);
      }
    }
  }, []);

  useEffect(() => {
    carregarOpcoes();
  }, [carregarOpcoes]);

  useEffect(() => {
    if (submitError && errorAlertRef.current) {
      errorAlertRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [submitError]);

  const solicitanteSelecionado = useMemo(
    () => solicitantes.find((s) => String(s.id) === String(solicitanteId)) || null,
    [solicitantes, solicitanteId]
  );

  const equipamentoSelecionado = useMemo(
    () =>
      equipamentosDisponiveis.find((eq) => String(eq.id) === String(equipamentoId)) ||
      null,
    [equipamentosDisponiveis, equipamentoId]
  );

  const limiteAtingido = Boolean(
    solicitanteSelecionado &&
      solicitanteSelecionado.emprestimos_ativos >=
        solicitanteSelecionado.limite_emprestimos
  );

  const prazoDias = solicitanteSelecionado
    ? solicitanteSelecionado.tipo === 'professor'
      ? 7
      : 2
    : null;

  const hojeBR = useMemo(() => obterHojeBR(), []);
  const previaDevolucaoBR = useMemo(() => {
    if (!solicitanteSelecionado) {
      return '—';
    }
    return calcularPreviaDevolucaoBR(solicitanteSelecionado.tipo);
  }, [solicitanteSelecionado]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current) {
      return;
    }
    if (!solicitanteId || !equipamentoId) {
      setSubmitError('Selecione o solicitante e o equipamento disponível antes de confirmar.');
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError('');

    try {
      const criado = await criarEmprestimo({
        equipamento_id: Number(equipamentoId),
        solicitante_id: Number(solicitanteId),
      });

      navigate('/emprestimos', {
        state: {
          successMessage: `Empréstimo registrado para ${criado.solicitante.nome}: ${criado.equipamento.nome} (${criado.equipamento.numero_patrimonio}). Devolução prevista para ${formatarDataBR(criado.data_prevista_devolucao)}.`,
        },
      });
    } catch (err) {
      setSubmitError(err.message || 'Não foi possível registrar o empréstimo.');
      // Atualiza opcoes em segundo plano sem desmontar o formulario nem ocultar o erro
      carregarOpcoes({ silent: true });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Nova Retirada"
        title="Novo Empréstimo"
        subtitle="Selecione o solicitante responsável e um equipamento disponível no acervo."
        actions={
          <Button
            variant="secondary"
            onClick={() => navigate('/emprestimos')}
            icon={<ArrowLeft className="w-4 h-4" />}
          >
            Voltar para Empréstimos
          </Button>
        }
      />

      {loadError ? (
        <Alert variant="error" title="Erro ao carregar dados">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <span>{loadError}</span>
            <Button variant="secondary" size="sm" onClick={() => carregarOpcoes()}>
              Tentar novamente
            </Button>
          </div>
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Coluna Esquerda: Formulario de Retirada */}
        <section
          aria-label="Formulário de novo empréstimo"
          className="lg:col-span-7 bg-white border border-slate-200 rounded-xl shadow-panel p-6"
        >
          {loadingDados ? (
            <div className="space-y-5 animate-pulse">
              <div className="space-y-2">
                <div className="h-4 w-28 bg-slate-200 rounded" />
                <div className="h-10 w-full bg-slate-200/75 rounded-lg" />
              </div>
              <div className="space-y-2">
                <div className="h-4 w-40 bg-slate-200 rounded" />
                <div className="h-10 w-full bg-slate-200/75 rounded-lg" />
              </div>
              <div className="h-10 w-44 bg-slate-200 rounded-lg" />
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {submitError ? (
                <div ref={errorAlertRef}>
                  <Alert
                    variant="error"
                    title="Empréstimo bloqueado pela regra de negócio"
                    onClose={() => setSubmitError('')}
                  >
                    {submitError}
                  </Alert>
                </div>
              ) : null}

              <SelectField
                label="Solicitante"
                name="solicitante_id"
                required
                value={solicitanteId}
                onChange={(e) => {
                  setSolicitanteId(e.target.value);
                  setSubmitError('');
                }}
                disabled={solicitantes.length === 0 || submitting}
                helperText="Exibe a cota atual de empréstimos em aberto sobre o limite do perfil."
              >
                <option value="">Selecione um aluno ou professor…</option>
                {solicitantes.map((s) => {
                  const perfil = s.tipo === 'professor' ? 'Professor' : 'Aluno';
                  return (
                    <option key={s.id} value={s.id}>
                      {`${s.nome} (${s.matricula}) — ${perfil} [${s.emprestimos_ativos}/${s.limite_emprestimos} ativos]`}
                    </option>
                  );
                })}
              </SelectField>

              {solicitantes.length === 0 ? (
                <Alert variant="warning" title="Nenhum solicitante cadastrado">
                  Cadastre primeiro um aluno ou professor na página de{' '}
                  <Link
                    to="/solicitantes"
                    className="font-semibold underline hover:text-amber-950"
                  >
                    Solicitantes
                  </Link>
                  .
                </Alert>
              ) : null}

              {limiteAtingido ? (
                <Alert variant="warning" title="Limite de empréstimos atingido">
                  {solicitanteSelecionado.nome} já possui{' '}
                  <span className="font-mono font-semibold tabular-nums">
                    {solicitanteSelecionado.emprestimos_ativos}/
                    {solicitanteSelecionado.limite_emprestimos}
                  </span>{' '}
                  empréstimo(s) em aberto. Ao tentar confirmar, a API bloqueará a
                  operação (HTTP 409) até que uma devolução seja registrada.
                </Alert>
              ) : null}

              <SelectField
                label="Equipamento disponível"
                name="equipamento_id"
                required
                value={equipamentoId}
                onChange={(e) => {
                  setEquipamentoId(e.target.value);
                  setSubmitError('');
                }}
                disabled={equipamentosDisponiveis.length === 0 || submitting}
                helperText="Apenas equipamentos com status Disponível são listados para retirada."
              >
                <option value="">Selecione um equipamento disponível…</option>
                {equipamentosDisponiveis.map((eq) => (
                  <option key={eq.id} value={eq.id}>
                    {`[${eq.numero_patrimonio}] ${eq.nome} — ${eq.categoria}`}
                  </option>
                ))}
              </SelectField>

              {equipamentosDisponiveis.length === 0 ? (
                <Alert variant="warning" title="Nenhum equipamento disponível no momento">
                  Todos os itens estão emprestados ou em manutenção. Verifique o acervo em{' '}
                  <Link
                    to="/equipamentos"
                    className="font-semibold underline hover:text-amber-950"
                  >
                    Equipamentos
                  </Link>{' '}
                  ou registre uma devolução em{' '}
                  <Link
                    to="/emprestimos"
                    className="font-semibold underline hover:text-amber-950"
                  >
                    Empréstimos
                  </Link>
                  .
                </Alert>
              ) : null}

              <div className="pt-2 flex flex-wrap items-center gap-3 border-t border-slate-100">
                <Button
                  type="submit"
                  loading={submitting}
                  disabled={
                    submitting ||
                    !solicitanteId ||
                    !equipamentoId ||
                    equipamentosDisponiveis.length === 0
                  }
                  icon={<CheckCircle2 className="w-4 h-4" />}
                >
                  {submitting ? 'Confirmando…' : 'Confirmar empréstimo'}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => navigate('/emprestimos')}
                  disabled={submitting}
                >
                  Cancelar
                </Button>
              </div>
            </form>
          )}
        </section>

        {/* Coluna Direita: Card de Resumo Dinamico */}
        <aside
          aria-label="Resumo do empréstimo"
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl shadow-panel overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-ink">Resumo do Empréstimo</h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Pré-visualização automática das regras aplicadas
              </p>
            </div>
            <CalendarClock className="w-4 h-4 text-brand shrink-0" aria-hidden="true" />
          </div>

          <div className="p-5 space-y-4">
            {/* Solicitante selecionado */}
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/90 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-ink-muted">
                  <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  Solicitante
                </span>
                {solicitanteSelecionado ? (
                  <StatusBadge status={solicitanteSelecionado.tipo} />
                ) : null}
              </div>
              {solicitanteSelecionado ? (
                <>
                  <p className="text-sm font-semibold text-ink">
                    {solicitanteSelecionado.nome}
                  </p>
                  <p className="text-xs text-ink-secondary">
                    Matrícula{' '}
                    <span className="font-mono font-medium text-ink">
                      {solicitanteSelecionado.matricula}
                    </span>{' '}
                    • Empréstimos ativos:{' '}
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        limiteAtingido ? 'text-rose-700' : 'text-ink'
                      }`}
                    >
                      {solicitanteSelecionado.emprestimos_ativos}/
                      {solicitanteSelecionado.limite_emprestimos}
                    </span>
                  </p>
                </>
              ) : (
                <p className="text-sm text-ink-muted">
                  Selecione um solicitante para calcular prazo e cota.
                </p>
              )}
            </div>

            {/* Equipamento selecionado */}
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/90 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-ink-muted">
                  <Laptop className="w-3.5 h-3.5" aria-hidden="true" />
                  Equipamento
                </span>
                {equipamentoSelecionado ? (
                  <StatusBadge status={equipamentoSelecionado.status} />
                ) : null}
              </div>
              {equipamentoSelecionado ? (
                <>
                  <p className="text-sm font-semibold text-ink">
                    {equipamentoSelecionado.nome}
                  </p>
                  <p className="text-xs text-ink-secondary">
                    Patrimônio{' '}
                    <span className="font-mono font-medium text-ink">
                      {equipamentoSelecionado.numero_patrimonio}
                    </span>{' '}
                    • {equipamentoSelecionado.categoria}
                  </p>
                </>
              ) : (
                <p className="text-sm text-ink-muted">
                  Selecione um equipamento disponível no estoque.
                </p>
              )}
            </div>

            {/* Prazos aplicados */}
            <dl className="divide-y divide-slate-100 border border-slate-200 rounded-lg text-sm">
              <div className="flex items-center justify-between px-3.5 py-2.5 gap-3">
                <dt className="text-ink-secondary">Regra de prazo</dt>
                <dd className="font-medium text-ink text-right">
                  {solicitanteSelecionado
                    ? `${prazoDias} dias (${
                        solicitanteSelecionado.tipo === 'professor' ? 'Professor' : 'Aluno'
                      })`
                    : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5 gap-3">
                <dt className="text-ink-secondary">Data de retirada</dt>
                <dd className="font-mono text-xs sm:text-sm font-medium text-ink tabular-nums">
                  {hojeBR}
                </dd>
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5 gap-3 bg-brand-soft/45">
                <dt className="font-medium text-ink">Prévia da devolução</dt>
                <dd className="font-mono text-xs sm:text-sm font-semibold text-brand tabular-nums">
                  {previaDevolucaoBR}
                </dd>
              </div>
            </dl>

            <p className="text-xs text-ink-muted leading-relaxed">
              A data oficial de retirada e a data prevista de devolução são calculadas e
              gravadas pelo servidor no momento da confirmação.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
