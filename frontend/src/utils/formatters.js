/**
 * Utilitarios de formatacao de datas e rotulos sem deslocamento de fuso horario.
 */

/**
 * Converte uma data ISO ('YYYY-MM-DD') para o padrao brasileiro ('DD/MM/YYYY')
 * usando split de string para evitar deslocamento de dia por conversao UTC.
 * @param {string | null | undefined} isoDate
 * @returns {string}
 */
export function formatarDataBR(isoDate) {
  if (!isoDate || typeof isoDate !== 'string') {
    return '—';
  }

  const [datePart] = isoDate.trim().split(/[T ]/);
  const parts = datePart.split('-');
  if (parts.length !== 3) {
    return isoDate;
  }

  const [ano, mes, dia] = parts;
  if (!ano || !mes || !dia) {
    return isoDate;
  }

  return `${dia.padStart(2, '0')}/${mes.padStart(2, '0')}/${ano}`;
}

/**
 * Formata timestamp SQLite ('YYYY-MM-DD HH:MM:SS') para 'DD/MM/YYYY HH:MM'.
 * @param {string | null | undefined} isoDateTime
 * @returns {string}
 */
export function formatarDataHoraBR(isoDateTime) {
  if (!isoDateTime || typeof isoDateTime !== 'string') {
    return '—';
  }

  const [datePart, timePart] = isoDateTime.trim().split(/[T ]/);
  const dataFormatada = formatarDataBR(datePart);
  if (!timePart) {
    return dataFormatada;
  }

  const [hora, minuto] = timePart.split(':');
  if (!hora || !minuto) {
    return dataFormatada;
  }

  return `${dataFormatada} ${hora.padStart(2, '0')}:${minuto.padStart(2, '0')}`;
}

/**
 * Calcula uma previa local da data prevista de devolucao (+2 dias aluno / +7 professor)
 * para feedback visual antes do envio ao servidor.
 * @param {'aluno' | 'professor'} tipo
 * @returns {string}
 */
export function calcularPreviaDevolucaoBR(tipo) {
  const dias = tipo === 'professor' ? 7 : 2;
  const localHoje = new Date();
  localHoje.setDate(localHoje.getDate() + dias);
  const dia = String(localHoje.getDate()).padStart(2, '0');
  const mes = String(localHoje.getMonth() + 1).padStart(2, '0');
  const ano = localHoje.getFullYear();
  return `${dia}/${mes}/${ano}`;
}

/**
 * Formata contagem de dias em atraso no singular/plural.
 * @param {number} dias
 * @returns {string}
 */
export function formatarDiasAtraso(dias) {
  if (!dias || dias <= 0) {
    return '';
  }
  return dias === 1 ? '1 dia de atraso' : `${dias} dias de atraso`;
}
