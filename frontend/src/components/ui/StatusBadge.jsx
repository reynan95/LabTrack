const STATUS_CONFIG = {
  disponivel: {
    label: 'Disponível',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  devolvido: {
    label: 'Devolvido',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  emprestado: {
    label: 'Emprestado',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
    dotClass: 'bg-blue-600',
  },
  ativo: {
    label: 'Ativo',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
    dotClass: 'bg-blue-600',
  },
  manutencao: {
    label: 'Em manutenção',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  atrasado: {
    label: 'Atrasado',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-300 font-semibold',
    dotClass: 'bg-rose-600',
  },
  aluno: {
    label: 'Aluno',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-500',
  },
  professor: {
    label: 'Professor',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    dotClass: 'bg-indigo-600',
  },
};

/**
 * Badge semantico em portugues para status de equipamentos, situacao de emprestimos e perfis.
 * @param {object} props
 * @param {'disponivel' | 'emprestado' | 'manutencao' | 'ativo' | 'atrasado' | 'devolvido' | 'aluno' | 'professor'} props.status
 * @param {string} [props.suffix] Texto complementar opcional (ex.: '3d').
 * @param {string} [props.className='']
 */
export default function StatusBadge({ status, suffix = '', className = '' }) {
  const config = STATUS_CONFIG[status] || {
    label: status || 'Desconhecido',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-400',
  };

  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap',
        config.badgeClass,
        className,
      ].join(' ')}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full shrink-0 ${config.dotClass}`}
        aria-hidden="true"
      />
      <span>{suffix ? `${config.label} · ${suffix}` : config.label}</span>
    </span>
  );
}
