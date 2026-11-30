/**
 * Cabecalho padronizado das paginas do LabTrack com titulo, subtitulo e slot de acoes.
 * @param {object} props
 * @param {string} props.title
 * @param {string} [props.subtitle]
 * @param {string} [props.eyebrow]
 * @param {import('react').ReactNode} [props.actions=null]
 */
export default function PageHeader({ title, subtitle = '', eyebrow = '', actions = null }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-200">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.07em] text-brand mb-1">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
        {subtitle ? (
          <p className="mt-1 text-sm text-ink-secondary">{subtitle}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>
      ) : null}
    </div>
  );
}
