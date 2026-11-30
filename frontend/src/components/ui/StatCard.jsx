const VARIANT_STYLES = {
  default: {
    card: 'bg-white border-slate-200',
    iconWell: 'bg-slate-100 text-ink-secondary',
    value: 'text-ink',
  },
  info: {
    card: 'bg-white border-slate-200',
    iconWell: 'bg-blue-50 text-blue-700',
    value: 'text-ink',
  },
  success: {
    card: 'bg-white border-slate-200',
    iconWell: 'bg-emerald-50 text-emerald-700',
    value: 'text-ink',
  },
  warning: {
    card: 'bg-white border-amber-200',
    iconWell: 'bg-amber-50 text-amber-700',
    value: 'text-amber-900',
  },
  danger: {
    card: 'bg-rose-50/45 border-rose-200',
    iconWell: 'bg-rose-100 text-rose-700',
    value: 'text-rose-700',
  },
};

/**
 * Cartao compacto de indicador numerico com destaque semantico opcional.
 * @param {object} props
 * @param {string} props.title
 * @param {string | number} props.value
 * @param {string} [props.subtitle]
 * @param {import('react').ReactNode} [props.icon]
 * @param {'default' | 'info' | 'success' | 'warning' | 'danger'} [props.variant='default']
 */
export default function StatCard({
  title,
  value,
  subtitle = '',
  icon = null,
  variant = 'default',
}) {
  const styles = VARIANT_STYLES[variant] || VARIANT_STYLES.default;

  return (
    <div className={`border rounded-xl p-4 shadow-panel ${styles.card}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            {title}
          </p>
          <p className={`mt-1.5 text-2xl font-semibold tracking-tight tabular-nums ${styles.value}`}>
            {value}
          </p>
          {subtitle ? (
            <p className="mt-1 text-xs text-ink-secondary truncate">{subtitle}</p>
          ) : null}
        </div>
        {icon ? (
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${styles.iconWell}`}
            aria-hidden="true"
          >
            {icon}
          </div>
        ) : null}
      </div>
    </div>
  );
}
