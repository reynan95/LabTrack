import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Laptop,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wrench,
  X,
  ArrowLeftRight,
} from 'lucide-react';
import {
  Alert,
  Button,
  DataTable,
  InputField,
  Modal,
  PageHeader,
  SelectField,
  StatCard,
  StatusBadge,
} from '../components/ui';
import {
  atualizarEquipamento,
  criarEquipamento,
  excluirEquipamento,
  listarEquipamentos,
} from '../services/api';

const STATUS_FILTERS = [
  { key: '', label: 'Todos' },
  { key: 'disponivel', label: 'Disponível' },
  { key: 'emprestado', label: 'Emprestado' },
  { key: 'manutencao', label: 'Manutenção' },
];

const CATEGORIAS_SUGESTAO = [
  'Notebook',
  'Projetor',
  'Kit Arduino',
  'Tablet',
  'Multímetro Digital',
  'Instrumento',
];

const INITIAL_FORM = {
  nome: '',
  categoria: '',
  numero_patrimonio: '',
  status: 'disponivel',
};

export default function EquipamentosPage() {
  const [equipamentos, setEquipamentos] = useState([]);
  const [todosEquipamentos, setTodosEquipamentos] = useState([]);
  const [statusFiltro, setStatusFiltro] = useState('');
  const [busca, setBusca] = useState('');
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [feedback, setFeedback] = useState(null);

  // Modal de cadastro / edicao
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');
  const savingRef = useRef(false);

  // Modal de confirmacao de exclusao
  const [deletingItem, setDeletingItem] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const deletingRef = useRef(false);

  const carregarDados = useCallback(async (filtroAtual) => {
    setLoading(true);
    setPageError('');
    try {
      const [listaFiltrada, listaCompleta] = await Promise.all([
        listarEquipamentos(filtroAtual),
        filtroAtual ? listarEquipamentos('') : Promise.resolve(null),
      ]);
      setEquipamentos(listaFiltrada);
      setTodosEquipamentos(listaCompleta ?? listaFiltrada);
    } catch (err) {
      setPageError(err.message || 'Não foi possível carregar os equipamentos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregarDados(statusFiltro);
  }, [carregarDados, statusFiltro]);

  const resumo = useMemo(() => {
    const counts = {
      total: todosEquipamentos.length,
      disponivel: 0,
      emprestado: 0,
      manutencao: 0,
    };
    todosEquipamentos.forEach((item) => {
      if (item.status in counts) {
        counts[item.status] += 1;
      }
    });
    return counts;
  }, [todosEquipamentos]);

  const equipamentosVisiveis = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) {
      return equipamentos;
    }
    return equipamentos.filter(
      (item) =>
        item.nome.toLowerCase().includes(termo) ||
        item.categoria.toLowerCase().includes(termo) ||
        item.numero_patrimonio.toLowerCase().includes(termo)
    );
  }, [equipamentos, busca]);

  const abrirNovoEquipamento = () => {
    setEditingItem(null);
    setFormData(INITIAL_FORM);
    setModalError('');
    setFormOpen(true);
  };

  const abrirEdicao = (item) => {
    setEditingItem(item);
    setFormData({
      nome: item.nome,
      categoria: item.categoria,
      numero_patrimonio: item.numero_patrimonio,
      status: item.status,
    });
    setModalError('');
    setFormOpen(true);
  };

  const fecharModalFormulario = () => {
    if (saving) {
      return;
    }
    setFormOpen(false);
    setModalError('');
  };

  const handleFormSubmit = async (event) => {
    event.preventDefault();
    if (savingRef.current) {
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setModalError('');

    const payload = {
      nome: formData.nome.trim(),
      categoria: formData.categoria.trim(),
      numero_patrimonio: formData.numero_patrimonio.trim(),
      status: formData.status,
    };

    try {
      if (editingItem) {
        const atualizado = await atualizarEquipamento(editingItem.id, payload);
        setFeedback({
          variant: 'success',
          message: `Equipamento "${atualizado.nome}" (${atualizado.numero_patrimonio}) atualizado com sucesso.`,
        });
      } else {
        const criado = await criarEquipamento(payload);
        setFeedback({
          variant: 'success',
          message: `Equipamento "${criado.nome}" (${criado.numero_patrimonio}) cadastrado com sucesso.`,
        });
      }
      setFormOpen(false);
      await carregarDados(statusFiltro);
    } catch (err) {
      setModalError(err.message || 'Não foi possível salvar o equipamento.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const abrirConfirmacaoExclusao = (item) => {
    setDeletingItem(item);
    setDeleteError('');
  };

  const fecharConfirmacaoExclusao = () => {
    if (deleting) {
      return;
    }
    setDeletingItem(null);
    setDeleteError('');
  };

  const confirmarExclusao = async () => {
    if (!deletingItem || deletingRef.current) {
      return;
    }
    deletingRef.current = true;
    setDeleting(true);
    setDeleteError('');
    try {
      const alvo = deletingItem;
      await excluirEquipamento(alvo.id);
      setDeletingItem(null);
      setFeedback({
        variant: 'success',
        message: `Equipamento "${alvo.nome}" (${alvo.numero_patrimonio}) excluído com sucesso.`,
      });
      await carregarDados(statusFiltro);
    } catch (err) {
      setDeleteError(err.message || 'Não foi possível excluir o equipamento.');
    } finally {
      deletingRef.current = false;
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'numero_patrimonio',
      header: 'Patrimônio',
      render: (row) => (
        <span
          translate="no"
          className="inline-flex items-center px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 font-mono text-xs font-medium text-ink tabular-nums"
        >
          {row.numero_patrimonio}
        </span>
      ),
    },
    {
      key: 'nome',
      header: 'Equipamento',
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-ink truncate">{row.nome}</p>
          <p className="text-xs text-ink-secondary mt-0.5">{row.categoria}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'acoes',
      header: 'Ações',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => abrirEdicao(row)}
            icon={<Pencil className="w-3.5 h-3.5" />}
            aria-label={`Editar ${row.nome}`}
          >
            Editar
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => abrirConfirmacaoExclusao(row)}
            icon={<Trash2 className="w-3.5 h-3.5" />}
            aria-label={`Excluir ${row.nome}`}
            className="text-rose-700 hover:bg-rose-50 hover:text-rose-800"
          >
            Excluir
          </Button>
        </div>
      ),
    },
  ];

  const isEditingEmprestado = editingItem?.status === 'emprestado';

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Inventário"
        title="Equipamentos"
        subtitle="Gerencie os equipamentos do laboratório, códigos de patrimônio e disponibilidade operacional."
        actions={
          <Button onClick={abrirNovoEquipamento} icon={<Plus className="w-4 h-4" />}>
            Novo equipamento
          </Button>
        }
      />

      {feedback ? (
        <Alert
          variant={feedback.variant}
          onClose={() => setFeedback(null)}
        >
          {feedback.message}
        </Alert>
      ) : null}

      {pageError ? (
        <Alert variant="error" title="Erro ao carregar inventário">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <span>{pageError}</span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => carregarDados(statusFiltro)}
            >
              Tentar novamente
            </Button>
          </div>
        </Alert>
      ) : null}

      {/* Faixa compacta de indicadores */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total no acervo"
          value={resumo.total}
          subtitle="Itens cadastrados"
          icon={<Laptop className="w-4 h-4" />}
        />
        <StatCard
          title="Disponíveis"
          value={resumo.disponivel}
          subtitle="Prontos para retirada"
          variant="success"
          icon={<CheckCircle2 className="w-4 h-4" />}
        />
        <StatCard
          title="Emprestados"
          value={resumo.emprestado}
          subtitle="Em posse de solicitantes"
          variant="info"
          icon={<ArrowLeftRight className="w-4 h-4" />}
        />
        <StatCard
          title="Em manutenção"
          value={resumo.manutencao}
          subtitle="Indisponíveis no momento"
          variant={resumo.manutencao > 0 ? 'warning' : 'default'}
          icon={<Wrench className="w-4 h-4" />}
        />
      </div>

      {/* Barra de filtros e busca */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 bg-white border border-slate-200 rounded-xl p-3 shadow-panel">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filtrar equipamentos por status"
        >
          {STATUS_FILTERS.map((filter) => {
            const active = statusFiltro === filter.key;
            const count =
              filter.key === '' ? resumo.total : resumo[filter.key] ?? 0;
            return (
              <button
                key={filter.key || 'todos'}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFiltro(filter.key)}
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
            name="busca-equipamento"
            aria-label="Buscar equipamento por nome, categoria ou patrimônio"
            placeholder="Buscar nome, categoria ou patrimônio…"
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

      {/* Tabela de equipamentos */}
      <DataTable
        columns={columns}
        data={equipamentosVisiveis}
        loading={loading}
        emptyTitle={
          busca
            ? 'Nenhum equipamento corresponde à busca'
            : 'Nenhum equipamento encontrado'
        }
        emptyDescription={
          busca
            ? 'Tente outro termo de pesquisa ou limpe os filtros ativos.'
            : statusFiltro
              ? 'Não há equipamentos com o status selecionado no momento.'
              : 'Cadastre o primeiro equipamento do laboratório para começar.'
        }
        emptyAction={
          busca || statusFiltro ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setBusca('');
                setStatusFiltro('');
              }}
            >
              Limpar filtros
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={abrirNovoEquipamento}
              icon={<Plus className="w-4 h-4" />}
            >
              Novo equipamento
            </Button>
          )
        }
      />

      {/* Modal de Cadastro / Edicao */}
      <Modal
        open={formOpen}
        onClose={fecharModalFormulario}
        closeOnBackdrop={!saving}
        title={editingItem ? 'Editar equipamento' : 'Novo equipamento'}
        subtitle={
          editingItem
            ? `Atualize os dados cadastrais do patrimônio ${editingItem.numero_patrimonio}.`
            : 'Preencha os dados do equipamento para adicioná-lo ao inventário.'
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={fecharModalFormulario}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="equipamento-form"
              loading={saving}
            >
              {saving
                ? 'Salvando…'
                : editingItem
                  ? 'Salvar alterações'
                  : 'Cadastrar equipamento'}
            </Button>
          </>
        }
      >
        <form id="equipamento-form" onSubmit={handleFormSubmit} noValidate className="space-y-4">
          {modalError ? (
            <Alert variant="error" title="Não foi possível salvar">
              {modalError}
            </Alert>
          ) : null}

          <InputField
            label="Nome do equipamento"
            name="nome"
            required
            autoComplete="off"
            placeholder="Ex.: Notebook Dell Latitude 3440…"
            value={formData.nome}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, nome: e.target.value }))
            }
          />

          <div>
            <InputField
              label="Categoria"
              name="categoria"
              required
              autoComplete="off"
              list="categorias-equipamentos"
              placeholder="Ex.: Notebook…"
              value={formData.categoria}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, categoria: e.target.value }))
              }
              helperText="Escolha uma sugestão ou informe outra categoria do laboratório."
            />
            <datalist id="categorias-equipamentos">
              {CATEGORIAS_SUGESTAO.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          </div>

          <InputField
            label="Número de patrimônio"
            name="numero_patrimonio"
            required
            spellCheck={false}
            autoComplete="off"
            inputClassName="font-mono"
            placeholder="Ex.: LAB-NB-010…"
            value={formData.numero_patrimonio}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                numero_patrimonio: e.target.value,
              }))
            }
            helperText="Código único de identificação patrimonial (comparação sem distinção de maiúsculas)."
          />

          <SelectField
            label="Status operacional"
            name="status"
            required
            disabled={isEditingEmprestado}
            value={formData.status}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, status: e.target.value }))
            }
            helperText={
              isEditingEmprestado
                ? 'Este equipamento está emprestado no momento. O status voltará para disponível automaticamente ao registrar a devolução do empréstimo.'
                : 'Itens novos ou editados podem alternar entre Disponível e Em manutenção.'
            }
            options={
              isEditingEmprestado
                ? [{ value: 'emprestado', label: 'Emprestado' }]
                : [
                    { value: 'disponivel', label: 'Disponível' },
                    { value: 'manutencao', label: 'Em manutenção' },
                  ]
            }
          />
        </form>
      </Modal>

      {/* Modal de Confirmacao de Exclusao */}
      <Modal
        open={Boolean(deletingItem)}
        onClose={fecharConfirmacaoExclusao}
        closeOnBackdrop={!deleting}
        size="sm"
        title="Excluir equipamento"
        subtitle="Esta ação remove permanentemente o cadastro do inventário."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={fecharConfirmacaoExclusao}
              disabled={deleting}
            >
              {deleteError ? 'Fechar' : 'Cancelar'}
            </Button>
            {!deleteError ? (
              <Button
                variant="danger"
                onClick={confirmarExclusao}
                loading={deleting}
              >
                {deleting ? 'Excluindo…' : 'Confirmar exclusão'}
              </Button>
            ) : null}
          </>
        }
      >
        <div className="space-y-4">
          {deleteError ? (
            <Alert variant="error" title="Exclusão bloqueada">
              {deleteError}
            </Alert>
          ) : null}

          {deletingItem ? (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <p className="text-sm font-semibold text-ink">{deletingItem.nome}</p>
              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
                <span className="font-mono font-medium text-ink">
                  {deletingItem.numero_patrimonio}
                </span>
                <span>•</span>
                <span>{deletingItem.categoria}</span>
                <span>•</span>
                <StatusBadge status={deletingItem.status} />
              </div>
            </div>
          ) : null}

          {!deleteError ? (
            <p className="text-sm text-ink-secondary leading-relaxed">
              Equipamentos que estiverem emprestados ou que possuam histórico de
              empréstimos não podem ser removidos para preservar a rastreabilidade.
            </p>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}
