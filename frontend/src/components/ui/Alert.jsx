import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

const ALERT_VARIANTS = {
  error: {
    container: 'bg-rose-50 border-rose-200 text-rose-900',
    iconColor: 'text-rose-600',
    Icon: AlertCircle,
    role: 'alert',
  },
  success: {
    container: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    iconColor: 'text-emerald-600',
    Icon: CheckCircle2,
    role: 'status',
  },
  warning: {
    container: 'bg-amber-50 border-amber-200 text-amber-900',
    iconColor: 'text-amber-600',
    Icon: AlertTriangle,
    role: 'alert',
  },
  info: {
    container: 'bg-blue-50 border-blue-200 text-blue-900',
    iconColor: 'text-blue-600',
    Icon: Info,
    role: 'status',
  },
};

/**
 * Banner de feedback operacional para erros da API e confirmacoes.
 * @param {object} props
 * @param {'error' | 'success' | 'warning' | 'info'} [props.variant='info']
 * @param {string} [props.title]
 * @param {import('react').ReactNode} props.children
 * @param {() => void} [props.onClose]
 * @param {string} [props.className='']
 */
export default function Alert({
  variant = 'info',
  title = '',
  children,
  onClose = null,
  className = '',
}) {
  const config = ALERT_VARIANTS[variant] || ALERT_VARIANTS.info;
  const { Icon } = config;

  return (
    <div
      role={config.role}
      className={[
        'flex items-start gap-3 px-4 py-3 rounded-xl border text-sm',
        config.container,
        className,
      ].join(' ')}
    >
      <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${config.iconColor}`} aria-hidden="true" />
      <div className="flex-1 min-w-0">
        {title ? <p className="font-semibold mb-0.5">{title}</p> : null}
        <div className="leading-relaxed">{children}</div>
      </div>
      {onClose ? (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dispensar aviso"
          className="p-1 rounded-md opacity-70 hover:opacity-100 hover:bg-black/5 transition-opacity shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
