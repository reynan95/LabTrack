/**
 * Camada centralizada de comunicacao com a API REST do LabTrack.
 */

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '');

/**
 * Erro padronizado retornado pelas chamadas HTTP da API LabTrack.
 */
export class ApiError extends Error {
  /**
   * @param {string} message Mensagem amigavel pronta para exibicao ao usuario.
   * @param {number} status Codigo HTTP (ou 0 quando houver falha de rede).
   * @param {unknown} [details] Payload bruto de erro retornado pelo servidor.
   */
  constructor(message, status, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

/**
 * Monta query string ignorando valores vazios, nulos ou indefinidos.
 * @param {Record<string, string | number | undefined | null>} params
 * @returns {string}
 */
function buildQueryString(params) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  });
  const encoded = search.toString();
  return encoded ? `?${encoded}` : '';
}

/**
 * Extrai a mensagem legivel do corpo de erro FastAPI (`detail`).
 * @param {unknown} data
 * @param {number} status
 * @returns {string}
 */
function extractErrorMessage(data, status) {
  if (data && typeof data === 'object' && 'detail' in data) {
    const { detail } = data;
    if (typeof detail === 'string' && detail.trim()) {
      return detail;
    }
    if (Array.isArray(detail) && detail.length > 0) {
      return detail
        .map((item) => (typeof item?.msg === 'string' ? item.msg : JSON.stringify(item)))
        .join(' ');
    }
  }
  return `Erro inesperado ao comunicar com a API (HTTP ${status}).`;
}

/**
 * Executa uma requisicao HTTP contra o back-end FastAPI com tratamento consistente de erros.
 * @template T
 * @param {string} path Caminho relativo do endpoint (ex.: '/equipamentos').
 * @param {RequestInit} [options] Configuracoes opcionais do fetch.
 * @returns {Promise<T>}
 */
export async function request(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch (networkError) {
    throw new ApiError(
      `Não foi possível conectar ao servidor do LabTrack (${API_BASE_URL}). Verifique se o back-end FastAPI está em execução.`,
      0,
      networkError
    );
  }

  if (response.status === 204) {
    return null;
  }

  const rawText = await response.text();
  let parsed = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = rawText;
    }
  }

  if (!response.ok) {
    throw new ApiError(extractErrorMessage(parsed, response.status), response.status, parsed);
  }

  return parsed;
}

// ============================================================================
// Equipamentos
// ============================================================================

/**
 * Lista equipamentos cadastrados, com filtro opcional por status.
 * @param {'disponivel' | 'emprestado' | 'manutencao' | ''} [status]
 */
export function listarEquipamentos(status) {
  return request(`/equipamentos${buildQueryString({ status })}`);
}

/**
 * Cadastra um novo equipamento no laboratorio.
 * @param {{ nome: string, categoria: string, numero_patrimonio: string, status?: 'disponivel' | 'manutencao' }} payload
 */
export function criarEquipamento(payload) {
  return request('/equipamentos', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * Atualiza dados cadastrais e/ou status permitido de um equipamento.
 * @param {number} id
 * @param {{ nome: string, categoria: string, numero_patrimonio: string, status?: 'disponivel' | 'emprestado' | 'manutencao' }} payload
 */
export function atualizarEquipamento(id, payload) {
  return request(`/equipamentos/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

/**
 * Exclui um equipamento disponivel que nao possua historico de emprestimos.
 * @param {number} id
 */
export function excluirEquipamento(id) {
  return request(`/equipamentos/${id}`, {
    method: 'DELETE',
  });
}

// ============================================================================
// Solicitantes
// ============================================================================

/**
 * Lista alunos e professores com contagem de emprestimos ativos e limite.
 * @param {'aluno' | 'professor' | ''} [tipo]
 */
export function listarSolicitantes(tipo) {
  return request(`/solicitantes${buildQueryString({ tipo })}`);
}

/**
 * Cadastra um novo solicitante (aluno ou professor).
 * @param {{ nome: string, matricula: string, email: string, tipo: 'aluno' | 'professor' }} payload
 */
export function criarSolicitante(payload) {
  return request('/solicitantes', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// ============================================================================
// Emprestimos
// ============================================================================

/**
 * Lista emprestimos com situacao calculada em tempo real no back-end.
 * @param {'ativo' | 'atrasado' | 'devolvido' | ''} [situacao]
 */
export function listarEmprestimos(situacao) {
  return request(`/emprestimos${buildQueryString({ situacao })}`);
}

/**
 * Registra a retirada de um equipamento para um solicitante.
 * @param {{ equipamento_id: number, solicitante_id: number }} payload
 */
export function criarEmprestimo(payload) {
  return request('/emprestimos', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * Registra a devolucao de um emprestimo em aberto e libera o equipamento.
 * @param {number} id
 */
export function registrarDevolucao(id) {
  return request(`/emprestimos/${id}/devolucao`, {
    method: 'PATCH',
  });
}
