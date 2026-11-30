import { Inbox } from 'lucide-react';

const ALIGN_CLASSES = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

/**
 * Tabela responsiva reutilizavel com skeleton de carregamento, estado vazio e destaque condicional por linha.
 * @param {object} props
 * @param {Array<{ key: string, header: string, align?: 'left' | 'center' | 'right', headerClassName?: string, cellClassName?: string, render?: (row: any) => import('react').ReactNode }>} props.columns
 * @param {Array<any>} [props.data=[]]
 * @param {string | ((row: any) => string | number)} [props.rowKey='id']
 * @param {boolean} [props.loading=false]
 * @param {string} [props.emptyTitle='Nenhum registro encontrado']
 * @param {string} [props.emptyDescription='Ajuste os filtros ou cadastre um novo item para começar.']
 * @param {import('react').ReactNode} [props.emptyAction=null]
 * @param {(row: any) => string} [props.getRowClassName]
 */
export default function DataTable({
  columns,
  data = [],
  rowKey = 'id',
  loading = false,
  emptyTitle = 'Nenhum registro encontrado',
  emptyDescription = 'Ajuste os filtros ou cadastre um novo item para começar.',
  emptyAction = null,
  getRowClassName,
}) {
  const resolveKey = (row, index) => {
    if (typeof rowKey === 'function') {
      return rowKey(row);
    }
    return row?.[rowKey] ?? index;
  };

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl shadow-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={[
                      'px-4 py-3 text-xs font-semibold uppercase tracking-wider text-ink-muted whitespace-nowrap',
                      ALIGN_CLASSES[col.align || 'left'],
                    ].join(' ')}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Array.from({ length: 5 }).map((_, rowIdx) => (
                <tr key={rowIdx} className="animate-pulse">
                  {columns.map((col, colIdx) => (
                    <td key={col.key} className="px-4 py-3.5">
                      <div
                        className={[
                          'h-4 bg-slate-200/75 rounded',
                          colIdx === 0 ? 'w-36' : 'w-24',
                          col.align === 'right' ? 'ml-auto' : '',
                        ].join(' ')}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl shadow-panel px-6 py-12 text-center">
        <div className="mx-auto mb-3 w-11 h-11 rounded-full bg-slate-100 text-ink-muted flex items-center justify-center">
          <Inbox className="w-5 h-5" aria-hidden="true" />
        </div>
        <h3 className="text-sm font-semibold text-ink">{emptyTitle}</h3>
        <p className="mt-1 text-sm text-ink-secondary max-w-md mx-auto">
          {emptyDescription}
        </p>
        {emptyAction ? <div className="mt-4 flex justify-center">{emptyAction}</div> : null}
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-panel overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-slate-50/90 border-b border-slate-200">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={[
                    'px-4 py-3 text-xs font-semibold uppercase tracking-wider text-ink-muted whitespace-nowrap',
                    ALIGN_CLASSES[col.align || 'left'],
                    col.headerClassName || '',
                  ].join(' ')}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.map((row, idx) => {
              const customRowClass = getRowClassName ? getRowClassName(row) : '';
              return (
                <tr
                  key={resolveKey(row, idx)}
                  className={[
                    'transition-colors duration-100',
                    customRowClass || 'hover:bg-slate-50/80',
                  ].join(' ')}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={[
                        'px-4 py-3.5 text-sm text-ink align-middle',
                        ALIGN_CLASSES[col.align || 'left'],
                        col.cellClassName || '',
                      ].join(' ')}
                    >
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
