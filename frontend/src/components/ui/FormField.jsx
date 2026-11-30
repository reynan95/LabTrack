import { useId } from 'react';

function FieldContainer({ id, label, required, helperText, error, className = '', children }) {
  const helperId = `${id}-helper`;
  const errorId = `${id}-error`;

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label ? (
        <label htmlFor={id} className="block text-sm font-medium text-ink">
          {label}
          {required ? (
            <span className="ml-1 text-rose-600" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
      ) : null}

      {children({
        id,
        'aria-invalid': error ? 'true' : undefined,
        'aria-describedby': error ? errorId : helperText ? helperId : undefined,
      })}

      {error ? (
        <p id={errorId} className="text-xs font-medium text-rose-700" role="alert">
          {error}
        </p>
      ) : helperText ? (
        <p id={helperId} className="text-xs text-ink-muted">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}

const BASE_CONTROL_CLASSES =
  'w-full h-10 px-3 text-sm bg-white text-ink rounded-lg border transition-colors placeholder:text-slate-400 disabled:bg-slate-100 disabled:text-ink-muted disabled:cursor-not-allowed';

/**
 * Campo de texto padronizado com label, indicacao de obrigatorio, ajuda e erro.
 * @param {object} props
 * @param {string} [props.label]
 * @param {boolean} [props.required=false]
 * @param {string} [props.helperText]
 * @param {string} [props.error]
 * @param {string} [props.id]
 * @param {string} [props.className='']
 * @param {string} [props.inputClassName='']
 */
export function InputField({
  label,
  required = false,
  helperText = '',
  error = '',
  id,
  className = '',
  inputClassName = '',
  ...inputProps
}) {
  const generatedId = useId();
  const fieldId = id || generatedId;

  return (
    <FieldContainer
      id={fieldId}
      label={label}
      required={required}
      helperText={helperText}
      error={error}
      className={className}
    >
      {(ariaProps) => (
        <input
          {...ariaProps}
          required={required}
          className={[
            BASE_CONTROL_CLASSES,
            error
              ? 'border-rose-400 focus:border-rose-500'
              : 'border-slate-300 hover:border-slate-400 focus:border-brand',
            inputClassName,
          ].join(' ')}
          {...inputProps}
        />
      )}
    </FieldContainer>
  );
}

/**
 * Campo de selecao padronizado aceitando array `options` ou `<option>` filhos.
 * @param {object} props
 * @param {string} [props.label]
 * @param {boolean} [props.required=false]
 * @param {string} [props.helperText]
 * @param {string} [props.error]
 * @param {string} [props.id]
 * @param {Array<{ value: string | number, label: string, disabled?: boolean }>} [props.options]
 * @param {string} [props.className='']
 * @param {string} [props.selectClassName='']
 * @param {import('react').ReactNode} [props.children]
 */
export function SelectField({
  label,
  required = false,
  helperText = '',
  error = '',
  id,
  options = null,
  className = '',
  selectClassName = '',
  children,
  ...selectProps
}) {
  const generatedId = useId();
  const fieldId = id || generatedId;

  return (
    <FieldContainer
      id={fieldId}
      label={label}
      required={required}
      helperText={helperText}
      error={error}
      className={className}
    >
      {(ariaProps) => (
        <select
          {...ariaProps}
          required={required}
          className={[
            BASE_CONTROL_CLASSES,
            error
              ? 'border-rose-400 focus:border-rose-500'
              : 'border-slate-300 hover:border-slate-400 focus:border-brand',
            selectClassName,
          ].join(' ')}
          {...selectProps}
        >
          {options
            ? options.map((opt) => (
                <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                  {opt.label}
                </option>
              ))
            : children}
        </select>
      )}
    </FieldContainer>
  );
}
