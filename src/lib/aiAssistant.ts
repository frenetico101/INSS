export type AIAssistantMode =
  | 'DUVIDA'
  | 'EXPLICAR_QUESTAO'
  | 'PLANO_ESTUDO'
  | 'REVISAR_ERROS'
  | 'FLASHCARDS'
  | 'TREINO_RAPIDO';

export interface AIAssistantContext {
  tela: string;
  bancoQuestoes: number;
  desempenho?: {
    respondidas: number;
    acertos: number;
    percentual: number;
    sequencia: number;
  };
  temasComErro?: string[];
  questaoAtual?: {
    enunciado: string;
    alternativas?: string[];
    resposta?: string;
    tema?: string;
    explicacao?: string;
  };
}

export interface AIFlashcard {
  frente: string;
  verso: string;
}

export interface AITrainingQuestion {
  banca: string;
  formato: 'CERTO_ERRADO' | 'MULTIPLA_ESCOLHA';
  enunciado: string;
  alternativas: string[];
  resposta_correta: 'A' | 'B' | 'C' | 'D' | 'E' | 'CERTO' | 'ERRADO';
  explicacao: string;
}

export interface AIAssistantAnswer {
  resposta: string;
  resumo: string;
  proximos_passos: string[];
  flashcards: AIFlashcard[];
  questoes_treino: AITrainingQuestion[];
  modelo?: string;
  provedor?: string;
  fallback_ativo?: boolean;
  aviso_provedor?: string;
}

interface AssistantApiResponse extends Partial<AIAssistantAnswer> {
  success: boolean;
  error?: unknown;
}

export interface AIConversationTurn {
  role: 'user' | 'assistant';
  text: string;
}

const API_ENDPOINT = '/api/cloud';
const SESSION_CACHE_PREFIX = 'inss_ai_cache_v6_three_boards:';


const extractApiError = (value: unknown, status: number) => {
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    for (const key of ['message', 'detail', 'description', 'code']) {
      const item = record[key];
      if (typeof item === 'string' && item.trim()) return item.trim();
    }
    if (record.error !== undefined && record.error !== value) return extractApiError(record.error, status);
  }
  return `Falha HTTP ${status} ao consultar a IA.`;
};

const stableHash = (value: string) => {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
};

const sanitizeAnswer = (payload: AssistantApiResponse): AIAssistantAnswer => ({
  resposta: String(payload.resposta || '').trim(),
  resumo: String(payload.resumo || '').trim(),
  proximos_passos: Array.isArray(payload.proximos_passos)
    ? payload.proximos_passos.map((item) => String(item || '').trim()).filter(Boolean).slice(0, 5)
    : [],
  flashcards: Array.isArray(payload.flashcards)
    ? payload.flashcards
      .map((item) => ({ frente: String(item?.frente || '').trim(), verso: String(item?.verso || '').trim() }))
      .filter((item) => item.frente && item.verso)
      .slice(0, 8)
    : [],
  questoes_treino: Array.isArray(payload.questoes_treino)
    ? payload.questoes_treino
      .map((item) => ({
        banca: String(item?.banca || 'FCC'),
        formato: (item?.formato==='CERTO_ERRADO' ? 'CERTO_ERRADO':'MULTIPLA_ESCOLHA') as AITrainingQuestion['formato'],
        enunciado: String(item?.enunciado || '').trim(),
        alternativas: Array.isArray(item?.alternativas) ? item.alternativas.map((option) => String(option || '').trim()).slice(0, 5) : [],
        resposta_correta: String(item?.resposta_correta || 'A').trim().toUpperCase() as AITrainingQuestion['resposta_correta'],
        explicacao: String(item?.explicacao || '').trim(),
      }))
      .filter((item) => item.enunciado && (item.formato==='CERTO_ERRADO' ? item.alternativas.length===2 && ['CERTO','ERRADO'].includes(item.resposta_correta) : item.alternativas.length === 5 && /^[A-E]$/.test(item.resposta_correta)))
      .slice(0, 3)
    : [],
  modelo: payload.modelo,
  provedor: payload.provedor,
  fallback_ativo: Boolean(payload.fallback_ativo) || ['groq', 'misto'].includes(String(payload.provedor || '').toLowerCase()),
  aviso_provedor: String(payload.aviso_provedor || '').trim() || (
    ['groq', 'misto'].includes(String(payload.provedor || '').toLowerCase())
      ? 'Aviso: a OpenAI principal não concluiu a solicitação; esta resposta foi gerada pela reserva Groq.'
      : ''
  ),
});

export const askInssAssistant = async (
  mode: AIAssistantMode,
  message: string,
  context: AIAssistantContext,
  history: AIConversationTurn[] = [],
  signal?: AbortSignal,
): Promise<AIAssistantAnswer> => {
  const normalizedMessage = message.trim();
  if (!normalizedMessage) throw new Error('Digite uma pergunta ou escolha uma ação rápida.');

  const safeHistory = history
    .slice(-12)
    .map((turn) => ({
      role: turn.role,
      text: String(turn.text || '').trim().slice(0, 1800),
    }))
    .filter((turn) => turn.text);

  const requestBody = JSON.stringify({
    action: 'assistente',
    modo: mode,
    mensagem: normalizedMessage,
    contexto: context,
    historico: safeHistory,
  });
  const cacheKey = `${SESSION_CACHE_PREFIX}${stableHash(requestBody)}`;

  try {
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) return sanitizeAnswer(JSON.parse(cached) as AssistantApiResponse);
  } catch {
    // Cache de sessão é opcional.
  }

  const response = await fetch(API_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: requestBody,
    signal,
  });
  const rawResponse = await response.text();
  let payload: AssistantApiResponse;
  try {
    payload = JSON.parse(rawResponse) as AssistantApiResponse;
  } catch {
    payload = { success: false, error: rawResponse || `Resposta inválida da API (HTTP ${response.status}).` };
  }
  if (!response.ok || !payload.success) {
    throw new Error(extractApiError(payload.error, response.status));
  }

  const answer = sanitizeAnswer(payload);
  if (!answer.resposta) throw new Error('A IA não retornou uma resposta válida.');

  try {
    sessionStorage.setItem(cacheKey, JSON.stringify(answer));
  } catch {
    // Cache de sessão é opcional.
  }
  return answer;
};
