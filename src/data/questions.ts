import { sanitizeQuestionBank, type QuestionBankReport } from '../lib/questionBank';
import { INSS_QUESTION_BANK_VERSION, INSS_QUESTION_BANK_METHODOLOGY } from './inssSimulationsMeta';

export type QuestionType = 'CERTO_ERRADO' | 'MULTIPLA_ESCOLHA';
export type DifficultyLevel = 'FÁCIL' | 'MÉDIO' | 'DIFÍCIL';

export interface AdvancedComment {
  simples: string;
  tecnico: string;
  pegadinha: string;
  dicaProva: string;
}

export interface QuestionQualityMeta {
  itemUid: string;
  originId: string;
  blueprint: 'direct' | 'contextual-direct' | 'text-analysis' | 'source-mapping' | 'multi-statement' | 'assertion-reason' | 'case-review';
  cognitiveLevel: string;
  group: string;
  difficultyBasis: string;
  verifiedAt: string;
  legalCutoff: string;
  officialQuestion: false;
  authorship: 'autoral-inédita';
}

export interface Question {
  [key: string]: unknown;
  id: number;
  baseId?: string;
  topicId?: string;
  category: string;
  text: string;
  type: QuestionType;
  options?: string[];
  answer: string | boolean;
  explanation?: string;
  supportText?: string;
  supportTitle?: string;
  source: string;
  banca?: string;
  tema?: string;
  artigo?: string;
  difficulty?: DifficultyLevel;
  pitfall?: string;
  tags?: string[];
  comentarioAvancado?: AdvancedComment;
  officialSources?: string[];
  qualityMeta?: QuestionQualityMeta;
  simuladoId?: string;
  numeroNoSimulado?: number;
  blocoOficial?: 'GERAIS' | 'ESPECIFICOS';
}

export interface QuestionBankStatus {
  ready: boolean;
  loading: boolean;
  complete: boolean;
  total: number;
  revision: number;
  error: string | null;
  source: 'memory' | 'indexeddb' | 'network' | 'none';
}

const SANITIZE_OPTIONS = {
  allowedTypes: ['MULTIPLA_ESCOLHA','CERTO_ERRADO'],
  allowedCategories: [
    'PORTUGUES',
    'ETICA','DIREITO_CONSTITUCIONAL','INFORMATICA','RACIOCINIO_LOGICO',
    'DIREITO_ADMINISTRATIVO',
    'PREVIDENCIARIO',
  ],
  minimumQuestionsByCategory: 1,
};

const emptyBank = sanitizeQuestionBank<Question>([], SANITIZE_OPTIONS);

export let QUESTIONS: Question[] = [];
export let QUESTION_BANK_REPORT: QuestionBankReport = emptyBank.report;
export const QUESTION_BANK_VERSION = INSS_QUESTION_BANK_VERSION;
export let QUESTION_BANK_LOAD_ERROR: string | null = null;

let revision = 0;
let loadPromise: Promise<Question[]> | null = null;
const subscribers = new Set<(status: QuestionBankStatus) => void>();
let status: QuestionBankStatus = {
  ready: false,
  loading: false,
  complete: false,
  total: 0,
  revision,
  error: null,
  source: 'none',
};

const currentStatus = (): QuestionBankStatus => ({
  ...status,
  total: QUESTIONS.length,
  error: QUESTION_BANK_LOAD_ERROR ?? status.error,
});

export const getQuestionBankStatus = (): QuestionBankStatus => currentStatus();

export const subscribeQuestionBank = (listener: (nextStatus: QuestionBankStatus) => void) => {
  subscribers.add(listener);
  listener(currentStatus());
  return () => { subscribers.delete(listener); };
};

const publishStatus = (nextStatus: Omit<QuestionBankStatus, 'revision' | 'total'>) => {
  revision += 1;
  status = {
    ...nextStatus,
    total: QUESTIONS.length,
    revision,
  };
  subscribers.forEach((listener) => listener(currentStatus()));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('inss-question-bank-updated', { detail: currentStatus() }));
  }
};

export const initializeQuestionBank = async (): Promise<Question[]> => {
  if (QUESTIONS.length === INSS_QUESTION_BANK_METHODOLOGY.totalVersions && status.ready) return QUESTIONS;
  if (loadPromise) return loadPromise;

  QUESTION_BANK_LOAD_ERROR = null;
  publishStatus({ ready: false, loading: true, complete: false, error: null, source: 'none' });

  loadPromise = import('./inssQuestionBank')
    .then(({ INSS_QUESTIONS }) => {
      const sanitized = sanitizeQuestionBank<Question>(INSS_QUESTIONS, SANITIZE_OPTIONS);
      QUESTIONS = sanitized.questions;
      QUESTION_BANK_REPORT = sanitized.report;
      if (QUESTIONS.length !== INSS_QUESTION_BANK_METHODOLOGY.totalVersions) {
        throw new Error(`Falha de integridade: eram esperadas ${INSS_QUESTION_BANK_METHODOLOGY.totalVersions} questões e foram encontradas ${QUESTIONS.length}.`);
      }
      publishStatus({ ready: true, loading: false, complete: true, error: null, source: 'memory' });
      return QUESTIONS;
    })
    .catch((error) => {
      QUESTION_BANK_LOAD_ERROR = error instanceof Error ? error.message : 'Não foi possível carregar o banco de questões.';
      publishStatus({ ready: false, loading: false, complete: false, error: QUESTION_BANK_LOAD_ERROR, source: 'none' });
      loadPromise = null;
      throw error;
    });

  return loadPromise;
};

export const loadCompleteQuestionBank = async (): Promise<Question[]> => initializeQuestionBank();
