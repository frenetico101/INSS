/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import './index.css';
import './interaction-fixes.css';
import './layout-wide-fixes.css';
import './hero-compact-fixes.css';
import './hero-hard-compact.css';
import './antigravity-premium.css';
import './ai-assistant.css';
import './study-studio.css';
import './responsive-overhaul.css';
import './touch-recovery.css';

import React, { Suspense, useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BookOpen, 
  CheckCircle2, 
  XCircle, 
  ChevronRight, 
  ChevronLeft,
  RotateCcw, 
  Trophy, 
  Home,
  Info,
  AlertCircle,
  Scale,
  Shield,
  FileText,
  Landmark,
  Type,
  Users,
  LayoutDashboard,
  Calendar,
  Book,
  Menu,
  X,
  BarChart3,
  Edit3,
  Trash2,
  CheckCircle,
  Circle,
  TrendingUp,
  Zap,
  Target,
  Clock,
  Award,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  Download,
  Search,
  Volume2,
  Mic,
  Flame,
  Star,
  Brain,
  Eye,
  EyeOff,
  Settings,
  Share2,
  FileDown,
  Flag,
  ClipboardCheck,
  Gavel,
  LogOut,
} from 'lucide-react';
import { QUESTIONS, Question, DifficultyLevel, AdvancedComment, getQuestionBankStatus, initializeQuestionBank, loadCompleteQuestionBank, subscribeQuestionBank } from './data/questions';
import {
  INSS_SIMULATIONS,
  INSS_QUESTION_BANK_METHODOLOGY,
  type InssSimulation,
  type Board,
} from './data/inssSimulationsMeta';
import type { StudyCategory, ContentItem } from './data/studyContent';
import type { TrendTopic } from './data/trendAnalysis';
import type { MindMapNode, MindMapEdge } from './components/MindMap';
import BankPracticeView from './views/BankPracticeView';
import QuestionVariants from './components/QuestionVariants';
import { scoreAnswers, summarizeExam } from './lib/examScoring';
import AIAssistant from './components/AIAssistant';
import { SRSEntry, calculateNextReview } from './lib/srsEngine';
import {
  normalizeAccountProgress,
  type AccountProgressData,
  type StudyMastery,
} from './lib/accountProgress';
import { format, subDays, startOfDay, isSameDay, addMonths, subMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval, isSameMonth, isToday, addDays } from 'date-fns';

const DashboardView = React.lazy(() => import('./views/DashboardView'));
const ScheduleView = React.lazy(() => import('./views/ScheduleView'));
const ManualView = React.lazy(() => import('./views/ManualView'));
const SearchView = React.lazy(() => import('./views/SearchView'));
const ReviewView = React.lazy(() => import('./views/ReviewView'));
const ContentView = React.lazy(() => import('./views/ContentView'));
const ErrorsView = React.lazy(() => import('./views/ErrorsView'));
const MindMapView = React.lazy(() => import('./views/MindMapView'));
const ClosestExamsView = React.lazy(() => import('./views/ClosestExamsView'));
// Import da página de leis. Esta tela apresenta resumos estruturados das
// principais legislações citadas no edital.
const LawsView = React.lazy(() => import('./views/LawsView'));
const TrendAnalysisView = React.lazy(() => import('./views/TrendAnalysisView'));


// Adicionamos a opção 'LEIS' ao tipo View para suportar a nova aba de leis.
type View =
  | 'HOME'
  | 'QUIZ'
  | 'RESULTS'
  | 'CADERNO_ERROS'
  | 'DASHBOARD'
  | 'MANUAL'
  | 'CRONOGRAMA'
  | 'CONTEUDO'
  | 'MAPA_MENTAL'
  | 'SRS_REVIEW'
  | 'SEARCH'
  | 'BANCA_QUESTOES'
  | 'PROVAS_INSS'
  | 'TENDENCIAS'
  | 'STRESS_MODE'
  // View dedicada às leis do edital. Ao selecionar esta opção no menu,
  // o usuário será direcionado para uma coleção de resumos legislativos.
  | 'LEIS';

interface ErrorEntry extends SRSEntry {
  notes: string;
  mastered: boolean;
  tema?: string;
  artigo?: string;
  pitfall?: string;
}

interface AnswerHistoryEntry {
  id: number;
  correct: boolean;
  answeredAt: string;
  category: string;
  tema: string;
  artigo?: string;
  difficulty: DifficultyLevel;
  pitfall?: string;
  source: string;
}

interface SearchDocument {
  id: string;
  docType: 'conteudo' | 'questao';
  title: string;
  text: string;
  moreInfo?: string;
  questionId?: number;
  source?: string;
  tema?: string;
  artigo?: string;
  pitfall?: string;
}

interface Stats {
  totalAttempted: number;
  totalCorrect: number;
  categoryStats: Record<string, { attempted: number; correct: number }>;
  history: { date: string; score: number; total: number }[];
  xp: number;
  level: number;
  streak: number;
  lastStudyDate: string | null;
  contributionData: { date: string; count: number }[];
}

interface ScheduleItem {
  id: string;
  day: string;
  topic: string;
  completed: boolean;
}

type PlannerEventType = 'ESTUDO' | 'REVISAO' | 'QUESTOES' | 'SIMULADO' | 'LEMBRETE' | 'DESCANSO';
type PlannerPriority = 'ALTA' | 'MEDIA' | 'BAIXA';

interface PlannerEvent {
  id: string;
  date: string;
  title: string;
  type: PlannerEventType;
  subject: string;
  notes: string;
  priority: PlannerPriority;
  completed: boolean;
}

interface AppBackupPayload {
  contestId: 'INSS_TSS';
  version: number;
  exportedAt: string;
  stats: Stats;
  errorNotebook: ErrorEntry[];
  answerHistory: AnswerHistoryEntry[];
  schedule: ScheduleItem[];
  plannerEvents: PlannerEvent[];
  studyMastery: Record<string, StudyMastery>;
  studyNotes: Record<string, string>;
  dailyReviewDismissedDate: string | null;
}

const DEFAULT_STATS: Stats = {
  totalAttempted: 0,
  totalCorrect: 0,
  categoryStats: {},
  history: [],
  xp: 0,
  level: 1,
  streak: 0,
  lastStudyDate: null,
  contributionData: [],
};

const isPlainObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const buildStatsState = (value?: Partial<Stats> | null): Stats => ({
  ...DEFAULT_STATS,
  ...(value ?? {}),
  categoryStats: isPlainObject(value?.categoryStats) ? (value?.categoryStats as Stats['categoryStats']) : {},
  history: Array.isArray(value?.history) ? value!.history : [],
  xp: typeof value?.xp === 'number' ? value.xp : 0,
  level: typeof value?.level === 'number' ? value.level : 1,
  streak: typeof value?.streak === 'number' ? value.streak : 0,
  lastStudyDate: typeof value?.lastStudyDate === 'string' || value?.lastStudyDate === null ? (value?.lastStudyDate ?? null) : null,
  contributionData: Array.isArray(value?.contributionData) ? value!.contributionData : [],
});

type DeferredInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

declare global {
  interface WindowEventMap {
    beforeinstallprompt: DeferredInstallPromptEvent;
  }
}

/** Disciplinas do programa de referência de Técnico do INSS (2022). */
const CATEGORIES = [
  {id:'PORTUGUES',name:'Língua Portuguesa',icon:Type,color:'bg-blue-500'},
  {id:'ETICA',name:'Ética no Serviço Público',icon:Shield,color:'bg-teal-500'},
  {id:'DIREITO_CONSTITUCIONAL',name:'Direito Constitucional',icon:Landmark,color:'bg-violet-500'},
  {id:'DIREITO_ADMINISTRATIVO',name:'Direito Administrativo',icon:Scale,color:'bg-indigo-500'},
  {id:'INFORMATICA',name:'Informática',icon:Info,color:'bg-cyan-500'},
  {id:'RACIOCINIO_LOGICO',name:'Raciocínio Lógico',icon:Brain,color:'bg-amber-500'},
  {id:'PREVIDENCIARIO',name:'Seguridade Social e Legislação Previdenciária',icon:Users,color:'bg-emerald-500'},
];
const difficultyStyles:Record<DifficultyLevel,string> = {FÁCIL:"bg-emerald-50 text-emerald-700",MÉDIO:"bg-blue-50 text-blue-700",DIFÍCIL:"bg-rose-50 text-rose-700"};
const getQuestionMeta = (q:Question) => ({
  banca:q.banca ?? 'CEBRASPE',tema:q.tema ?? q.category,artigo:q.artigo ?? '',
  pitfall:q.pitfall ?? '',difficulty:q.difficulty ?? 'MÉDIO',tags:q.tags ?? [q.category],
  comentario:q.comentarioAvancado ?? {simples:q.explanation ?? '',tecnico:q.artigo ?? '',pegadinha:q.pitfall ?? '',dicaProva:'Confira as condições do enunciado.'}
});

const formatAnswerLabel = (question: Question, value: boolean | string) => {
  if (question.type === 'CERTO_ERRADO') {
    return value === true ? 'CERTO' : 'ERRADO';
  }
  return String(value);
};


const normalizeCertainWrongValue = (value: boolean | string) => {
  if (typeof value === 'boolean') return value;
  const normalized = String(value).trim().toLowerCase();
  if (['certo', 'c', 'true', 'verdadeiro'].includes(normalized)) return true;
  if (['errado', 'e', 'false', 'falso'].includes(normalized)) return false;
  return value;
};

const isAnswerCorrect = (question: Question, userChoice: boolean | string) => {
  if (question.type === 'CERTO_ERRADO') {
    return normalizeCertainWrongValue(userChoice) === normalizeCertainWrongValue(question.answer);
  }
  if (typeof question.answer === 'string' && /^X\b/i.test(question.answer.trim())) {
    return true;
  }
  return String(userChoice).trim() === String(question.answer).trim();
};

const matchesUiCategory = (question:Question,categoryId:string) => categoryId==='ALL' || question.category===categoryId;

const getToneByAccuracy = (accuracy: number) => {
  if (accuracy >= 80) return { badge: 'text-emerald-700 bg-emerald-50', bar: 'bg-emerald-500' };
  if (accuracy >= 60) return { badge: 'text-blue-700 bg-blue-50', bar: 'bg-blue-500' };
  if (accuracy >= 40) return { badge: 'text-amber-700 bg-amber-50', bar: 'bg-amber-500' };
  return { badge: 'text-rose-700 bg-rose-50', bar: 'bg-rose-500' };
};

const stripHtmlEntities = (value: string) => value
  .replace(/【[^】]*】/g, ' ')
  .replace(/filecite[^]*/g, ' ')
  .replace(/&nbsp;/gi, ' ')
  .replace(/&amp;/gi, '&')
  .replace(/&lt;/gi, '<')
  .replace(/&gt;/gi, '>')
  .replace(/&quot;/gi, '"')
  .replace(/&#39;/gi, "'")
  .replace(/&#(\d+);/g, (_, code) => {
    try {
      return String.fromCharCode(Number(code));
    } catch {
      return '';
    }
  })
  .replace(/[ -‏‪-‮]/g, ' ')
  .replace(/&[a-zA-Z]+;/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const cleanDisplayText = (value?: string) => stripHtmlEntities(value ?? '').replace(/\s+/g, ' ').trim();

const buildSpeechFriendlyText = (title: string, item: ContentItem) => {
  const parts = [title, item.text, item.moreInfo].filter(Boolean).map((part) => cleanDisplayText(String(part)));
  return parts.join('. ');
};

const PLANNER_TYPE_STYLES: Record<PlannerEventType, string> = {
  ESTUDO: 'bg-blue-50 text-blue-700 border-blue-200',
  REVISAO: 'bg-amber-50 text-amber-700 border-amber-200',
  QUESTOES: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  SIMULADO: 'bg-violet-50 text-violet-700 border-violet-200',
  LEMBRETE: 'bg-slate-100 text-slate-700 border-slate-200',
  DESCANSO: 'bg-teal-50 text-teal-700 border-teal-200',
};

interface AuthenticatedUser {
  id: number;
  username: string;
  is_admin: boolean;
}

interface AppProps {
  authenticatedUser?: AuthenticatedUser;
  initialProgress: AccountProgressData;
  onProgressChange: (progress: AccountProgressData) => void;
  onLogout?: () => void;
}

export default function App({ authenticatedUser, initialProgress, onProgressChange, onLogout }: AppProps) {
  const accountProgress = useMemo(() => normalizeAccountProgress(initialProgress), [initialProgress]);
  const [view, setView] = useState<View>('HOME');
  const [selectedBanca,setSelectedBanca] = useState<Board>('CEBRASPE');
  const [activeSimulation,setActiveSimulation] = useState<InssSimulation|null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: 'info' | 'success' | 'warning' } | null>(null);
  const [isSelectingTime, setIsSelectingTime] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [simulationDuration, setSimulationDuration] = useState(0);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<DeferredInstallPromptEvent | null>(null);
  const [isAppInstalled, setIsAppInstalled] = useState(false);
  const [isInstallingApp, setIsInstallingApp] = useState(false);
  const [studyContent, setStudyContent] = useState<StudyCategory[]>([]);
  const [questionBankStatus, setQuestionBankStatus] = useState(getQuestionBankStatus);

  useEffect(() => subscribeQuestionBank(setQuestionBankStatus), []);

  useEffect(() => {
    let cancelled = false;
    const loadQuestionBank = () => {
      void initializeQuestionBank().catch((error) => {
        if (cancelled) return;
        setNotification({
          message: error instanceof Error ? error.message : 'Não foi possível carregar o banco de questões.',
          type: 'warning',
        });
      });
    };

    // A coleção de questões é carregada depois do primeiro quadro visual.
    // Cliques de treino continuam forçando o mesmo carregamento imediatamente.
    const idleWindow = window as Window & {
      requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const idleId = idleWindow.requestIdleCallback?.(loadQuestionBank, { timeout: 900 });
    const timerId = idleId === undefined ? window.setTimeout(loadQuestionBank, 40) : null;

    return () => {
      cancelled = true;
      if (idleId !== undefined) idleWindow.cancelIdleCallback?.(idleId);
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const loadContent = () => {
      void import('./data/inssStudyContent').then((module) => {
        if (!cancelled) setStudyContent(module.INSS_CORE_STUDY_CONTENT as StudyCategory[]);
      }).catch(() => {
        if (!cancelled) setNotification({ message: 'Não foi possível carregar os resumos de estudo.', type: 'warning' });
      });
    };

    const idleWindow = window as Window & { requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    const idleId = idleWindow.requestIdleCallback?.(loadContent, { timeout: 1200 });
    const timerId = idleId === undefined ? window.setTimeout(loadContent, 80) : null;

    return () => {
      cancelled = true;
      if (idleId !== undefined) idleWindow.cancelIdleCallback?.(idleId);
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, []);

  // Auto-hide notification
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsAppInstalled(isStandalone);

    const handleBeforeInstallPrompt = (event: DeferredInstallPromptEvent) => {
      event.preventDefault();
      setDeferredInstallPrompt(event);
    };

    const handleInstalled = () => {
      setDeferredInstallPrompt(null);
      setIsAppInstalled(true);
      setNotification({
        message: 'Aplicativo instalado com sucesso.',
        type: 'success',
      });
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleInstalled);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        setNotification({
          message: 'Não foi possível ativar o modo app offline neste navegador.',
          type: 'warning',
        });
      });
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const loadVoices = () => window.speechSynthesis.getVoices();
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [quizMode, setQuizMode] = useState<'TRAINING' | 'OFFICIAL' | 'REVIEW'>('TRAINING');
  const [quizQuestions, setQuizQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [answers, setAnswers] = useState<{ id: number; correct: boolean; userChoice: boolean | string }[]>([]);
  const [showExplanation, setShowExplanation] = useState(false);
  const [flaggedQuestionIds, setFlaggedQuestionIds] = useState<Set<number>>(new Set());
  const [currentReviewEntryId, setCurrentReviewEntryId] = useState<number | null>(null);
  const [mapNodes, setMapNodes] = useState<MindMapNode[]>([]);
  const [mapEdges, setMapEdges] = useState<MindMapEdge[]>([]);
  
  const [errorNotebook, setErrorNotebook] = useState<ErrorEntry[]>(() => accountProgress.errorNotebook as ErrorEntry[]);

  const [stats, setStats] = useState<Stats>(() => buildStatsState(
    isPlainObject(accountProgress.stats) ? accountProgress.stats as Partial<Stats> : null,
  ));

  const [answerHistory, setAnswerHistory] = useState<AnswerHistoryEntry[]>(() => accountProgress.answerHistory as AnswerHistoryEntry[]);
  const [studyMastery, setStudyMastery] = useState<Record<string, StudyMastery>>(() => accountProgress.studyMastery);
  const [studyNotes, setStudyNotes] = useState<Record<string, string>>(() => accountProgress.studyNotes);
  const [dailyReviewDismissedDate, setDailyReviewDismissedDate] = useState<string | null>(() => accountProgress.dailyReviewDismissedDate);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchDocument[]>([]);
  const [searchIndex, setSearchIndex] = useState<any>(null);
  const [stressTimeLeft, setStressTimeLeft] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeRecallMode, setActiveRecallMode] = useState(false);
  const [revealedItems, setRevealedItems] = useState<Set<string>>(new Set());

  const [selectedStudyCategoryId, setSelectedStudyCategoryId] = useState<
    string | 'ALL'
  >('ALL');
  const speechQueueRef = useRef<SpeechSynthesisUtterance[]>([]);
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [calendarMonth, setCalendarMonth] = useState<Date>(startOfMonth(new Date()));
  const [selectedPlannerDate, setSelectedPlannerDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [plannerFilter, setPlannerFilter] = useState<string>('ALL');
  const [editingPlannerEventId, setEditingPlannerEventId] = useState<string | null>(null);
  const [showDailyReviewGate, setShowDailyReviewGate] = useState(false);

  useEffect(() => {
    setFlaggedQuestionIds(new Set());
  }, [quizQuestions]);

  useEffect(() => {
    if (view !== 'SEARCH' || studyContent.length === 0 || !questionBankStatus.ready) return;
    let isCancelled = false;

    const yieldToBrowser = () => new Promise<void>((resolve) => {
      const idleWindow = window as Window & { requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number };
      if (idleWindow.requestIdleCallback) idleWindow.requestIdleCallback(resolve, { timeout: 120 });
      else window.setTimeout(resolve, 0);
    });

    const loadSearchIndex = async () => {
      const { default: FlexSearch } = await import('flexsearch');
      const index = new FlexSearch.Document({
        document: {
          id: 'id',
          index: ['title', 'text', 'moreInfo', 'tema', 'artigo', 'pitfall', 'source'],
          store: true
        },
        tokenize: 'forward'
      });

      let indexed = 0;
      for (let catIdx = 0; catIdx < studyContent.length; catIdx += 1) {
        const category = studyContent[catIdx];
        for (let topicIdx = 0; topicIdx < category.topics.length; topicIdx += 1) {
          const topic = category.topics[topicIdx];
          for (let itemIdx = 0; itemIdx < topic.content.length; itemIdx += 1) {
            const item = topic.content[itemIdx];
            index.add({
              id: `content-${catIdx}-${topicIdx}-${itemIdx}`,
              docType: 'conteudo',
              title: topic.title,
              text: item.text,
              moreInfo: item.moreInfo || '',
              tema: category.name,
              artigo: '',
              pitfall: '',
              source: 'Resumo estratégico'
            });
            indexed += 1;
            if (indexed % 80 === 0) await yieldToBrowser();
            if (isCancelled) return;
          }
        }
      }

      for (let questionIndex = 0; questionIndex < QUESTIONS.length; questionIndex += 1) {
        const question = QUESTIONS[questionIndex];
        const meta = getQuestionMeta(question);
        index.add({
          id: `question-${question.id}`,
          docType: 'questao',
          title: `${meta.tema} • ${question.source}`,
          text: question.text,
          moreInfo: question.explanation || meta.comentario.simples,
          questionId: question.id,
          source: question.source,
          tema: meta.tema,
          artigo: meta.artigo || '',
          pitfall: meta.pitfall || ''
        });
        if (questionIndex % 100 === 0) await yieldToBrowser();
        if (isCancelled) return;
      }

      if (!isCancelled) setSearchIndex(index);
    };

    void loadSearchIndex();
    return () => { isCancelled = true; };
  }, [view, studyContent, questionBankStatus.ready, questionBankStatus.complete]);

  useEffect(() => {
    if (searchQuery.trim().length > 2 && searchIndex) {
      const results = searchIndex.search(searchQuery, { limit: 12, enrich: true });
      const flattened = results.flatMap((result: any) => result.result.map((item: any) => item.doc as SearchDocument));
      const unique = Array.from(new Map<string, SearchDocument>(flattened.map((item: SearchDocument) => [item.id, item])).values());
      setSearchResults(unique.slice(0, 12));
    } else {
      setSearchResults([]);
    }
  }, [searchQuery, searchIndex]);

  const triggerLevelUpConfetti = useCallback(async () => {
    const { default: confetti } = await import('canvas-confetti');
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#2563eb', '#10b981', '#f59e0b']
    });
  }, []);

  const addXP = useCallback((amount: number) => {
    setStats(prev => {
      const newXP = prev.xp + amount;
      const newLevel = Math.floor(Math.sqrt(newXP / 100)) + 1;
      
      if (newLevel > prev.level) {
        void triggerLevelUpConfetti();
      }

      const today = format(new Date(), 'yyyy-MM-dd');
      let newStreak = prev.streak;
      if (prev.lastStudyDate !== today) {
        if (prev.lastStudyDate === format(subDays(new Date(), 1), 'yyyy-MM-dd')) {
          newStreak += 1;
        } else {
          newStreak = 1;
        }
      }

      const newContributionData = [...prev.contributionData];
      const existingDayIdx = newContributionData.findIndex(d => d.date === today);
      if (existingDayIdx > -1) {
        newContributionData[existingDayIdx].count += 1;
      } else {
        newContributionData.push({ date: today, count: 1 });
      }

      return {
        ...prev,
        xp: newXP,
        level: newLevel,
        streak: newStreak,
        lastStudyDate: today,
        contributionData: newContributionData
      };
    });
  }, [triggerLevelUpConfetti]);

  const speak = (text: string) => {

    if (!('speechSynthesis' in window)) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      speechQueueRef.current = [];
      setIsSpeaking(false);
      return;
    }

    const cleanText = cleanDisplayText(text);
    if (!cleanText) return;

    const chunks = cleanText.match(/[^.!?]+[.!?]?/g)?.map((chunk) => chunk.trim()).filter(Boolean) ?? [cleanText];
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find((voice) =>
      voice.lang.toLowerCase().includes('pt-br') && /natural|google|microsoft|luciana|francisca|maria|helena|david|desktop/i.test(voice.name)
    ) || voices.find((voice) => voice.lang.toLowerCase().includes('pt-br'));

    speechQueueRef.current = chunks.map((chunk) => {
      const utterance = new SpeechSynthesisUtterance(chunk);
      utterance.lang = 'pt-BR';
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.volume = 1;
      if (preferredVoice) utterance.voice = preferredVoice;
      return utterance;
    });

    const playNext = () => {
      const nextUtterance = speechQueueRef.current.shift();
      if (!nextUtterance) {
        setIsSpeaking(false);
        return;
      }
      nextUtterance.onstart = () => setIsSpeaking(true);
      nextUtterance.onend = playNext;
      nextUtterance.onerror = () => {
        setIsSpeaking(false);
        speechQueueRef.current = [];
      };
      window.speechSynthesis.speak(nextUtterance);
    };

    window.speechSynthesis.cancel();
    playNext();
  };

  const [schedule, setSchedule] = useState<ScheduleItem[]>(() => {
    const saved = accountProgress.schedule as ScheduleItem[];
    if (saved.length > 0) return saved;
    return [
      {"id": "1", "day": "Dia 1", "topic": "Seguridade: princípios e história + Português", "completed": false},
      {"id": "2", "day": "Dia 2", "topic": "RGPS: segurados obrigatórios + Ética", "completed": false},
      {"id": "3", "day": "Dia 3", "topic": "Filiação, inscrição e dependentes + Constitucional", "completed": false},
      {"id": "4", "day": "Dia 4", "topic": "Custeio: salário de contribuição + Lógica", "completed": false},
      {"id": "5", "day": "Dia 5", "topic": "Carência e qualidade de segurado + Informática", "completed": false},
      {"id": "6", "day": "Dia 6", "topic": "Lei 8.112: direitos e deveres + revisão RGPS", "completed": false},
      {"id": "7", "day": "Dia 7", "topic": "Simulado Cebraspe e revisão dos erros", "completed": false},
      {"id": "8", "day": "Dia 8", "topic": "Benefícios por incapacidade + Português", "completed": false},
      {"id": "9", "day": "Dia 9", "topic": "Salário-maternidade e salário-família + Ética", "completed": false},
      {"id": "10", "day": "Dia 10", "topic": "Pensão por morte e auxílio-reclusão + Constitucional", "completed": false},
      {"id": "11", "day": "Dia 11", "topic": "Aposentadorias e EC 103 + Lógica", "completed": false},
      {"id": "12", "day": "Dia 12", "topic": "BPC e auxílio-inclusão + Informática", "completed": false},
      {"id": "13", "day": "Dia 13", "topic": "Lei 9.784 e recursos previdenciários", "completed": false},
      {"id": "14", "day": "Dia 14", "topic": "Simulado FCC e revisão dos erros", "completed": false},
      {"id": "15", "day": "Dia 15", "topic": "Aposentadoria da pessoa com deficiência + Português", "completed": false},
      {"id": "16", "day": "Dia 16", "topic": "Pensões especiais: leis e alterações + Ética", "completed": false},
      {"id": "17", "day": "Dia 17", "topic": "Seguro-defeso e serviços previdenciários", "completed": false},
      {"id": "18", "day": "Dia 18", "topic": "Custeio: arrecadação e responsabilidade + Lógica", "completed": false},
      {"id": "19", "day": "Dia 19", "topic": "Reabilitação e atendimento ao público + Informática", "completed": false},
      {"id": "20", "day": "Dia 20", "topic": "Crimes, prescrição e decadência + Administrativo", "completed": false},
      {"id": "21", "day": "Dia 21", "topic": "Simulado FGV e revisão dos erros", "completed": false},
      {"id": "22", "day": "Dia 22", "topic": "RPPS, CTC e compensação + Português", "completed": false},
      {"id": "23", "day": "Dia 23", "topic": "IN 128 e alterações: processo e prova", "completed": false},
      {"id": "24", "day": "Dia 24", "topic": "EC 103: transições e cálculos + Constitucional", "completed": false},
      {"id": "25", "day": "Dia 25", "topic": "Contribuições abaixo do mínimo + Lógica", "completed": false},
      {"id": "26", "day": "Dia 26", "topic": "Pensões, BPC e benefícios: comparação + Informática", "completed": false},
      {"id": "27", "day": "Dia 27", "topic": "Revisão das leis 8.212 e 8.213", "completed": false},
      {"id": "28", "day": "Dia 28", "topic": "Simulado Cebraspe: 120 itens em 210 minutos", "completed": false},
      {"id": "29", "day": "Dia 29", "topic": "Revisão de erros por disciplina", "completed": false},
      {"id": "30", "day": "Dia 30", "topic": "Revisão final e ajustes do próximo ciclo", "completed": false},
    ];
  });

  const [plannerEvents, setPlannerEvents] = useState<PlannerEvent[]>(() => accountProgress.plannerEvents as PlannerEvent[]);

  const [plannerDraft, setPlannerDraft] = useState<{ title: string; type: PlannerEventType; subject: string; notes: string; priority: PlannerPriority }>({
    title: '',
    type: 'ESTUDO',
    subject: 'ASSISTENCIA_SOCIAL',
    notes: '',
    priority: 'MEDIA',
  });
  useEffect(() => {
    onProgressChange(normalizeAccountProgress({
      contestId: 'INSS_TSS',
      version: 2,
      stats,
      errorNotebook,
      answerHistory,
      schedule,
      plannerEvents,
      studyMastery,
      studyNotes,
      dailyReviewDismissedDate,
    }));
  }, [
    answerHistory,
    dailyReviewDismissedDate,
    errorNotebook,
    onProgressChange,
    plannerEvents,
    schedule,
    stats,
    studyMastery,
    studyNotes,
  ]);

  const ensureQuestionsAvailable = useCallback(async (complete = false) => {
    try {
      const questions = complete ? await loadCompleteQuestionBank() : await initializeQuestionBank();
      if (questions.length === 0) throw new Error('O banco não retornou questões disponíveis.');
      return questions;
    } catch (error) {
      setNotification({
        message: error instanceof Error ? error.message : 'Não foi possível carregar as questões.',
        type: 'warning',
      });
      return [] as Question[];
    }
  }, []);

  const getCategoryQuestionCount = useCallback((categoryId: string) => (
    QUESTIONS.filter((question) => matchesUiCategory(question, categoryId) && question.banca === selectedBanca).length
  ), [questionBankStatus.revision, selectedBanca]);


  const GENERAL_EXAM_CATEGORIES = CATEGORIES.map(c=>c.id).filter(id=>id!=='PREVIDENCIARIO');
  const SPECIFIC_EXAM_CATEGORIES = ['PREVIDENCIARIO'];
  const OFFICIAL_GENERAL_COUNT = activeSimulation?.generalCount ?? 50;
  const OFFICIAL_SPECIFIC_COUNT = activeSimulation?.specificCount ?? 70;
  const shuffleQuestions = (items: Question[]) => {
    const result=[...items];
    for(let n=result.length-1;n>0;n--){const k=Math.floor(Math.random()*(n+1));[result[n],result[k]]=[result[k],result[n]];}
    return result;
  };
  const startOfficialSimulation = async (simulation:InssSimulation) => {
    const bank=await ensureQuestionsAvailable(true); const byId=new Map(bank.map(q=>[q.id,q]));
    const selected=simulation.questionIds.map(id=>byId.get(id)).filter((q):q is Question=>Boolean(q));
    if(selected.length!==simulation.generalCount+simulation.specificCount){setNotification({message:'O banco do simulado está incompleto.',type:'warning'});return;}
    setActiveSimulation(simulation);setSelectedBanca(simulation.banca);setQuizMode('OFFICIAL');
    setQuizQuestions(selected);setSelectedCategory(simulation.title);setCurrentQuestionIndex(0);setScore(0);
    setAnswers([]);setFlaggedQuestionIds(new Set());setShowExplanation(false);setSimulationDuration(simulation.durationMinutes*60);
    setStressTimeLeft(simulation.durationMinutes*60);setView('QUIZ');
  };
  const startBoardMixedExam = async (amount:20|40) => {
    const bank=await ensureQuestionsAvailable(true);
    launchCustomQuiz(shuffleQuestions(bank.filter(q=>q.banca===selectedBanca)).slice(0,amount),amount,`Treino ${selectedBanca}`);
  };
  const startBoardByCategory = async (categoryId:string) => {
    const bank=await ensureQuestionsAvailable(true);
    const selected=shuffleQuestions(bank.filter(q=>q.banca===selectedBanca && q.category===categoryId)).slice(0,20);
    launchCustomQuiz(selected,Math.max(10,selected.length*2),categoryId);
  };
  const calculateOfficialObjectiveScore = (answerSet=answers) => scoreAnswers(quizQuestions,answerSet).total;
  const calculateOfficialSectionScores = (answerSet=answers) => scoreAnswers(quizQuestions,answerSet);
  const startOfficialExam = () => setView('BANCA_QUESTOES');

  const handleStartQuiz = (categoryId: string) => {
    setSelectedCategoryId(categoryId);
    setIsSelectingTime(true);
  };


  const startQuiz = async (durationMinutes: number) => {
    const bank = await ensureQuestionsAvailable(true);
    if (bank.length === 0) {
      setIsSelectingTime(false);
      return;
    }
    setQuizMode('TRAINING');
    const categoryId = selectedCategoryId;
    if (!categoryId) {
      setNotification({ message: 'Selecione uma categoria antes de iniciar.', type: 'warning' });
      setIsSelectingTime(false);
      return;
    }
    const questions = bank.filter((question) => matchesUiCategory(question, categoryId) && question.banca === selectedBanca);

    if (questions.length === 0) {
      setNotification({ message: 'Ainda não há questões cadastradas para esta categoria.', type: 'warning' });
      setIsSelectingTime(false);
      return;
    }
    const shuffled = shuffleQuestions(questions);

    setQuizQuestions(shuffled);
    setSelectedCategory(categoryId);
    setCurrentQuestionIndex(0);
    setScore(0);
    setAnswers([]);
    setShowExplanation(false);
    setSimulationDuration(durationMinutes * 60);
    setStressTimeLeft(durationMinutes * 60);
    setIsSelectingTime(false);
    setView('QUIZ');
  };


  const currentQuestion = quizQuestions[currentQuestionIndex];

  const getUiCategoryId = (category:string) => category;

  const handleAnswer = (userChoice: boolean | string) => {
    const isCorrect = isAnswerCorrect(currentQuestion, userChoice);
    const meta = getQuestionMeta(currentQuestion);
    const currentAnswer = { id: currentQuestion.id, correct: isCorrect, userChoice };

    if (quizMode === 'OFFICIAL') {
      setAnswers((current) => {
        const next = [...current];
        next[currentQuestionIndex] = currentAnswer;
        return next;
      });
      setShowExplanation(false);
      return;
    }
    
    setStats(prev => {
      const cat = getUiCategoryId(currentQuestion.category);
      const catStat = prev.categoryStats[cat] || { attempted: 0, correct: 0 };
      return {
        ...prev,
        totalAttempted: prev.totalAttempted + 1,
        totalCorrect: prev.totalCorrect + (isCorrect ? 1 : 0),
        categoryStats: {
          ...prev.categoryStats,
          [cat]: {
            attempted: catStat.attempted + 1,
            correct: catStat.correct + (isCorrect ? 1 : 0)
          }
        }
      };
    });

    setAnswerHistory(prev => [
      ...prev.slice(-499),
      {
        id: currentQuestion.id,
        correct: isCorrect,
        answeredAt: new Date().toISOString(),
        category: getUiCategoryId(currentQuestion.category),
        tema: meta.tema,
        artigo: meta.artigo,
        difficulty: meta.difficulty,
        pitfall: meta.pitfall,
        source: currentQuestion.source,
      }
    ]);

    if (isCorrect) {
      setScore(prev => prev + 1);
      addXP(meta.difficulty === 'DIFÍCIL' ? 40 : meta.difficulty === 'MÉDIO' ? 30 : 25);
    } else {
      setErrorNotebook(prev => {
        const existing = prev.find(e => e.id === currentQuestion.id);
        const baseEntry = {
          notes: existing?.notes ?? '',
          tema: meta.tema,
          artigo: meta.artigo,
          pitfall: meta.pitfall,
          questionId: currentQuestion.id,
          mastered: false,
          nextReviewDate: todayKey,
          lastReviewDate: '',
        };

        if (existing) {
          return prev.map(e => e.id === currentQuestion.id ? {
            ...e,
            ...baseEntry,
            interval: 0,
            repetitions: 0,
            easeFactor: Math.max(1.3, e.easeFactor ?? 2.5),
          } : e);
        }

        return [...prev, { 
          id: currentQuestion.id, 
          ...baseEntry,
          interval: 0,
          easeFactor: 2.5,
          repetitions: 0,
        }];
      });
    }
    
    const nextAnswers = (() => {
      const next = [...answers];
      next[currentQuestionIndex] = currentAnswer;
      return next;
    })();

    setAnswers(nextAnswers);

    setShowExplanation(true);
  };

  const goToQuizQuestion = (index: number) => {
    if (index < 0 || index >= quizQuestions.length) return;
    setCurrentQuestionIndex(index);
    setShowExplanation(false);
  };

  const toggleQuestionFlag = () => {
    if (!currentQuestion) return;
    setFlaggedQuestionIds((current) => {
      const next = new Set(current);
      if (next.has(currentQuestion.id)) next.delete(currentQuestion.id);
      else next.add(currentQuestion.id);
      return next;
    });
  };

  const submitOfficialSimulation = (forced = false) => {
    const completedAnswers = [...answers];
    const answerSet = completedAnswers.filter((answer): answer is { id: number; correct: boolean; userChoice: boolean | string } => Boolean(answer));
    const unanswered = Math.max(0, quizQuestions.length - answerSet.length);
    if (!forced && unanswered > 0 && !window.confirm(`Ainda há ${unanswered} questão(ões) em branco. Deseja entregar o simulado?`)) return;

    const finalRawScore = answerSet.filter((answer) => answer.correct).length;
    const finalWeightedScore = calculateOfficialObjectiveScore(answerSet);
    const answeredAt = new Date().toISOString();
    const reviewedToday = format(new Date(), 'yyyy-MM-dd');
    const questionById = new Map<number, Question>(
      quizQuestions.map((question): [number, Question] => [question.id, question]),
    );

    setStats((current) => {
      const categoryStats = { ...current.categoryStats };
      answerSet.forEach((answer) => {
        const question = questionById.get(answer.id);
        if (!question) return;
        const categoryId = getUiCategoryId(question.category);
        const previous = categoryStats[categoryId] ?? { attempted: 0, correct: 0 };
        categoryStats[categoryId] = {
          attempted: previous.attempted + 1,
          correct: previous.correct + (answer.correct ? 1 : 0),
        };
      });
      return {
        ...current,
        totalAttempted: current.totalAttempted + answerSet.length,
        totalCorrect: current.totalCorrect + finalRawScore,
        categoryStats,
        history: [
          ...current.history,
          {
            date: new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
            score: finalWeightedScore,
            total: quizQuestions.length,
          },
        ].slice(-10),
      };
    });

    setAnswerHistory((current) => [
      ...current,
      ...answerSet.map((answer) => {
        const question = questionById.get(answer.id)!;
        const meta = getQuestionMeta(question);
        return {
          id: answer.id,
          correct: answer.correct,
          answeredAt,
          category: getUiCategoryId(question.category),
          tema: meta.tema,
          artigo: meta.artigo,
          difficulty: meta.difficulty,
          pitfall: meta.pitfall,
          source: question.source,
        };
      }),
    ].slice(-500));

    setErrorNotebook((current) => {
      const next = [...current];
      answerSet.filter((answer) => !answer.correct).forEach((answer) => {
        const question = questionById.get(answer.id);
        if (!question) return;
        const meta = getQuestionMeta(question);
        const existingIndex = next.findIndex((entry) => entry.id === answer.id);
        const baseEntry = {
          id: answer.id,
          questionId: answer.id,
          notes: existingIndex >= 0 ? next[existingIndex].notes : '',
          tema: meta.tema,
          artigo: meta.artigo,
          pitfall: meta.pitfall,
          mastered: false,
          nextReviewDate: reviewedToday,
          lastReviewDate: '',
          interval: 0,
          easeFactor: existingIndex >= 0 ? Math.max(1.3, next[existingIndex].easeFactor ?? 2.5) : 2.5,
          repetitions: 0,
        };
        if (existingIndex >= 0) next[existingIndex] = { ...next[existingIndex], ...baseEntry };
        else next.push(baseEntry);
      });
      return next;
    });

    setAnswers(completedAnswers);
    setScore(finalRawScore);
    setShowExplanation(false);
    addXP(Math.max(50, finalRawScore * 5));
    setView('RESULTS');
  };

  const updateErrorNote = (id: number, notes: string) => {
    setErrorNotebook(prev => prev.map(e => e.id === id ? { ...e, notes } : e));
  };

  const toggleSchedule = (id: string) => {
    setSchedule(prev => prev.map(item => item.id === id ? { ...item, completed: !item.completed } : item));
    addXP(50);
  };

  const plannerEventsForSelectedDate = plannerEvents.filter((event) => event.date === selectedPlannerDate && (plannerFilter === 'ALL' || event.subject === plannerFilter));

  const calendarDays = eachDayOfInterval({
    start: startOfWeek(startOfMonth(calendarMonth), { weekStartsOn: 0 }),
    end: endOfWeek(endOfMonth(calendarMonth), { weekStartsOn: 0 }),
  });

  const filteredPlannerEvents = plannerEvents.filter((event) => plannerFilter === 'ALL' || event.subject === plannerFilter);

  const createPlannerEvent = () => {
    const title = cleanDisplayText(plannerDraft.title);
    if (!title) return;

    if (editingPlannerEventId) {
      setPlannerEvents((prev) => prev.map((event) => event.id === editingPlannerEventId ? {
        ...event,
        date: selectedPlannerDate,
        title,
        type: plannerDraft.type,
        subject: plannerDraft.subject,
        notes: cleanDisplayText(plannerDraft.notes),
        priority: plannerDraft.priority,
      } : event));
      setEditingPlannerEventId(null);
    } else {
      setPlannerEvents((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          date: selectedPlannerDate,
          title,
          type: plannerDraft.type,
          subject: plannerDraft.subject,
          notes: cleanDisplayText(plannerDraft.notes),
          priority: plannerDraft.priority,
          completed: false,
        },
      ].sort((a, b) => a.date.localeCompare(b.date)));
    }

    setPlannerDraft((prev) => ({ ...prev, title: '', notes: '', type: 'ESTUDO', priority: 'MEDIA' }));
  };

  const startEditPlannerEvent = (event: PlannerEvent) => {
    setSelectedPlannerDate(event.date);
    setPlannerDraft({
      title: event.title,
      type: event.type,
      subject: event.subject,
      notes: event.notes,
      priority: event.priority,
    });
    setEditingPlannerEventId(event.id);
  };

  const cancelPlannerEdit = () => {
    setEditingPlannerEventId(null);
    setPlannerDraft({
      title: '',
      type: 'ESTUDO',
      subject: plannerDraft.subject,
      notes: '',
      priority: 'MEDIA',
    });
  };

  const addPlannerReviewBlock = () => {
    setPlannerDraft((prev) => ({
      ...prev,
      title: `Revisão SRS + Caderno de Erros (${questionBankOverview.dueToday} item(ns))`,
      type: 'REVISAO',
      notes: 'Bloco dedicado a revisar os itens vencidos do SRS e consolidar correções importantes.',
      priority: 'ALTA',
    }));
  };

  const togglePlannerEvent = (id: string) => {
    setPlannerEvents((prev) => prev.map((event) => event.id === id ? { ...event, completed: !event.completed } : event));
    addXP(20);
  };

  const deletePlannerEvent = (id: string) => {
    setPlannerEvents((prev) => prev.filter((event) => event.id !== id));
  };

  const exportPlanner = () => {
    const blob = new Blob([JSON.stringify(plannerEvents, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'planner_inss_tss_tecnico.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportFullBackup = () => {
    const payload: AppBackupPayload = {
      version: 4,
      contestId: 'INSS_TSS',
      exportedAt: new Date().toISOString(),
      stats,
      errorNotebook,
      answerHistory,
      schedule,
      plannerEvents,
      studyMastery,
      studyNotes,
      dailyReviewDismissedDate,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `backup_inss_tss_tecnico_${format(new Date(), 'yyyy-MM-dd')}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setNotification({ message: 'Backup completo exportado com sucesso.', type: 'success' });
  };

  const seedCycleIntoPlanner = () => {
    const startDate = parseInt(format(new Date(), 'd'), 10) > 25 ? addDays(new Date(), 1) : new Date();
    const generated = schedule.map((item, index) => ({
      id: crypto.randomUUID(),
      date: format(addDays(startDate, index), 'yyyy-MM-dd'),
      title: item.topic,
      type: item.topic.toLowerCase().includes('simulado') ? 'SIMULADO' as PlannerEventType : item.topic.toLowerCase().includes('revisão') ? 'REVISAO' as PlannerEventType : 'ESTUDO' as PlannerEventType,
      subject: CATEGORIES.find(c=>item.topic.toLowerCase().includes(c.name.toLowerCase()))?.id ?? 'PREVIDENCIARIO',
      notes: 'Evento importado do ciclo estratégico de 30 dias.',
      priority: index % 7 === 6 ? 'ALTA' as PlannerPriority : 'MEDIA' as PlannerPriority,
      completed: item.completed,
    }));

    setPlannerEvents(generated);
    setCalendarMonth(startOfMonth(startDate));
    setSelectedPlannerDate(format(startDate, 'yyyy-MM-dd'));
  };

  const importPlanner = (file?: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) {
          setPlannerEvents(parsed);
          setNotification({ message: 'Calendário importado com sucesso.', type: 'success' });
          return;
        }

        setNotification({ message: 'O arquivo do calendário está em formato inválido.', type: 'warning' });
      } catch (error) {
        setNotification({ message: 'Não foi possível importar o arquivo do calendário.', type: 'warning' });
      }
    };
    reader.readAsText(file);
  };

  const importFullBackup = (file?: File | null) => {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<AppBackupPayload>;
        if (!isPlainObject(parsed) || parsed.contestId !== 'INSS_TSS') {
          throw new Error('invalid-backup');
        }

        setStats(buildStatsState(isPlainObject(parsed.stats) ? parsed.stats as Partial<Stats> : null));
        setErrorNotebook(Array.isArray(parsed.errorNotebook) ? parsed.errorNotebook : errorNotebook);
        setAnswerHistory(Array.isArray(parsed.answerHistory) ? parsed.answerHistory : answerHistory);
        setSchedule(Array.isArray(parsed.schedule) ? parsed.schedule : schedule);
        setPlannerEvents(Array.isArray(parsed.plannerEvents) ? parsed.plannerEvents : plannerEvents);
        setStudyMastery(isPlainObject(parsed.studyMastery) ? parsed.studyMastery as Record<string, StudyMastery> : studyMastery);
        setStudyNotes(isPlainObject(parsed.studyNotes) ? parsed.studyNotes as Record<string, string> : studyNotes);
        setDailyReviewDismissedDate(typeof parsed.dailyReviewDismissedDate === 'string'
          ? parsed.dailyReviewDismissedDate
          : dailyReviewDismissedDate);
        setNotification({ message: 'Backup completo restaurado com sucesso.', type: 'success' });
      } catch (error) {
        setNotification({ message: 'Não foi possível restaurar o backup completo.', type: 'warning' });
      }
    };
    reader.readAsText(file);
  };

  useEffect(() => {
    let timer: any;
    if (view === 'QUIZ' && !showExplanation && stressTimeLeft > 0) {
      timer = setInterval(() => {
        setStressTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            if (quizMode === 'OFFICIAL') {
              window.setTimeout(() => submitOfficialSimulation(true), 0);
            } else {
              setView('RESULTS');
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [view, showExplanation, stressTimeLeft, quizMode]);

  const handleSRSReview = (quality: number) => {
    const activeQuestion = quizQuestions[currentQuestionIndex];
    const item = errorNotebook.find(e => e.id === (currentReviewEntryId ?? activeQuestion?.id));
    if (!item) return;

    const safeQuality = Math.max(0, Math.min(5, quality));
    const nextReview = calculateNextReview(item.interval, item.easeFactor, item.repetitions, safeQuality);
    const reviewedToday = format(new Date(), 'yyyy-MM-dd');

    setErrorNotebook(prev => prev.map(e => e.id === item.id ? {
      ...e,
      ...nextReview,
      tema: e.tema ?? getQuestionMeta(activeQuestion).tema,
      artigo: e.artigo ?? getQuestionMeta(activeQuestion).artigo,
      pitfall: e.pitfall ?? getQuestionMeta(activeQuestion).pitfall,
      lastReviewDate: reviewedToday,
      mastered: safeQuality >= 4
    } : e));

    addXP(15 * Math.max(1, safeQuality));
    handleNextQuestion();
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < quizQuestions.length - 1) {
      const nextIndex = currentQuestionIndex + 1;
      setCurrentQuestionIndex(nextIndex);
      setCurrentReviewEntryId(quizQuestions[nextIndex]?.id ?? null);
      setShowExplanation(false);
    } else {
      setCurrentReviewEntryId(null);
      setStats(prev => ({
        ...prev,
        history: [
          ...prev.history,
          { 
            date: new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }), 
            score: score,
            total: quizQuestions.length 
          }
        ].slice(-10)
      }));
      setView('RESULTS');
    }
  };

  const todayKey = format(new Date(), 'yyyy-MM-dd');
  const getReviewQueue = useCallback((items: ErrorEntry[]) => {
    return items
      .filter((item) => {
        const nextDate = item.nextReviewDate || todayKey;
        const neverReviewed = !item.lastReviewDate || item.repetitions === 0;
        const reviewedToday = item.lastReviewDate === todayKey && item.repetitions > 0;
        return nextDate <= todayKey && (neverReviewed || !reviewedToday);
      })
      .sort((a, b) => {
        const repDiff = (a.repetitions ?? 0) - (b.repetitions ?? 0);
        if (repDiff !== 0) return repDiff;
        return String(a.nextReviewDate || '').localeCompare(String(b.nextReviewDate || ''));
      });
  }, [todayKey]);

  const startReviewFromEntries = useCallback((entries: ErrorEntry[], emptyMessage = 'Nada para revisar agora. Continue praticando!') => {
    const reviewQuestions = entries
      .map((entry) => QUESTIONS.find((question) => question.id === entry.questionId || question.id === entry.id))
      .filter(Boolean) as Question[];

    if (reviewQuestions.length === 0) {
      setNotification({
        message: emptyMessage,
        type: 'info',
      });
      return false;
    }

    setQuizQuestions(reviewQuestions);
    setCurrentQuestionIndex(0);
    setScore(0);
    setAnswers([]);
    setShowExplanation(false);
    setCurrentReviewEntryId(entries[0]?.id ?? reviewQuestions[0]?.id ?? null);
    setQuizMode('REVIEW');
    setView('SRS_REVIEW');
    return true;
  }, []);

  const startDueReview = useCallback(() => {
    const dueItems = getReviewQueue(errorNotebook);
    return startReviewFromEntries(dueItems, 'Nada para revisar agora. Continue praticando!');
  }, [errorNotebook, getReviewQueue, startReviewFromEntries]);

  useEffect(() => {
    const dueItems = getReviewQueue(errorNotebook);
    setShowDailyReviewGate(dueItems.length > 0 && dailyReviewDismissedDate !== todayKey);
  }, [dailyReviewDismissedDate, errorNotebook, getReviewQueue, todayKey]);

  const handleInstallApp = async () => {
    if (isAppInstalled) {
      setNotification({
        message: 'O app já está instalado neste dispositivo.',
        type: 'info',
      });
      return;
    }

    if (!deferredInstallPrompt) {
      setNotification({
        message: 'Abra o menu do navegador e use “Instalar app” ou “Adicionar à tela inicial”.',
        type: 'info',
      });
      return;
    }

    try {
      setIsInstallingApp(true);
      await deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;

      if (choice.outcome === 'dismissed') {
        setNotification({
          message: 'Instalação cancelada. Você pode tentar novamente quando quiser.',
          type: 'warning',
        });
      }
    } finally {
      setDeferredInstallPrompt(null);
      setIsInstallingApp(false);
    }
  };

  const launchCustomQuiz = useCallback((questions: Question[], durationMinutes: number, categoryLabel: string) => {
    if (questions.length === 0) {
      setNotification({
        message: 'Ainda não há questões disponíveis para este modo.',
        type: 'warning',
      });
      return;
    }

    const shuffled = shuffleQuestions(questions);
    setQuizQuestions(shuffled);
    setSelectedCategory(categoryLabel);
    setCurrentQuestionIndex(0);
    setScore(0);
    setAnswers([]);
    setShowExplanation(false);
    setSimulationDuration(durationMinutes * 60);
    setStressTimeLeft(durationMinutes * 60);
    setQuizMode('TRAINING');
    setView('QUIZ');
  }, []);

  const startTrendTopicQuiz = useCallback(async (topic: TrendTopic) => {
    const bank = await ensureQuestionsAvailable(true);
    const normalizeTrendText = (value: string) => value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
    const keywords = topic.keywords.map(normalizeTrendText);
    const matched = bank.filter((question) => {
      const haystack = normalizeTrendText([
        question.text,
        question.tema,
        question.source,
        question.category,
        ...(question.tags ?? []),
      ].filter(Boolean).join(' '));
      return question.banca===selectedBanca && keywords.some((keyword) => haystack.includes(keyword));
    });

    if (matched.length === 0) {
      setNotification({
        message: `Ainda não há questões suficientes no banco para “${topic.shortLabel}”. A lacuna foi mantida no painel para orientar a expansão do banco.`,
        type: 'warning',
      });
      return;
    }

    const selected = shuffleQuestions(matched).slice(0, Math.min(25, matched.length));
    launchCustomQuiz(selected, Math.max(12, Math.ceil(selected.length * 1.35)), `Tendência: ${topic.shortLabel}`);
  }, [ensureQuestionsAvailable, launchCustomQuiz, selectedBanca]);

  const startHardcoreMode = useCallback(async () => {
    const bank = await ensureQuestionsAvailable(true);
    const hardcoreQuestions = bank.filter((question) => {
      const meta = getQuestionMeta(question);
      return question.banca===selectedBanca && (meta.difficulty === 'DIFÍCIL' || Boolean(meta.pitfall));
    });
    const selected = hardcoreQuestions.length > 0 ? shuffleQuestions(hardcoreQuestions).slice(0, 25) : bank.slice(0, 25);
    if (hardcoreQuestions.length === 0 && selected.length > 0) {
      setNotification({ message: 'Modo intensivo adaptado com as questões mais recentes disponíveis.', type: 'info' });
    }
    launchCustomQuiz(selected, 35, 'Treino intensivo');
  }, [ensureQuestionsAvailable, launchCustomQuiz, selectedBanca]);

  const openSingleQuestion = useCallback((questionId: number) => {
    const question = QUESTIONS.find((item) => item.id === questionId);
    if (!question) return;
    launchCustomQuiz([question], 10, getUiCategoryId(question.category));
  }, [launchCustomQuiz]);

  const questionBankOverview = useMemo(() => ({
    total: QUESTIONS.length,
    boards: new Set(QUESTIONS.map(q=>q.banca)).size,
    loas: QUESTIONS.filter((question) => /loas/i.test(getQuestionMeta(question).tema)).length,
    tricky: QUESTIONS.filter((question) => Boolean(getQuestionMeta(question).pitfall)).length,
    multipleChoice: QUESTIONS.filter((question) => question.type === 'MULTIPLA_ESCOLHA').length,
    certoErrado: QUESTIONS.filter((question) => question.type === 'CERTO_ERRADO').length,
    dueToday: getReviewQueue(errorNotebook).length,
  }), [errorNotebook, questionBankStatus.revision]);

  const performanceAnalytics = useMemo(() => {
    const articleMap = new Map<string, { attempted: number; correct: number; recentAttempted: number; recentCorrect: number }>();
    const themeMap = new Map<string, { attempted: number; correct: number; recentAttempted: number; recentCorrect: number }>();
    const pitfallMap = new Map<string, { attempted: number; correct: number; recentAttempted: number; recentCorrect: number }>();
    const recentHistory = answerHistory.slice(-25);
    const recentIds = new Set(recentHistory.map((entry) => entry.answeredAt));

    const upsertMetric = (
      source: Map<string, { attempted: number; correct: number; recentAttempted: number; recentCorrect: number }>,
      label: string,
      entry: AnswerHistoryEntry,
    ) => {
      const current = source.get(label) ?? { attempted: 0, correct: 0, recentAttempted: 0, recentCorrect: 0 };
      current.attempted += 1;
      current.correct += entry.correct ? 1 : 0;

      if (recentIds.has(entry.answeredAt)) {
        current.recentAttempted += 1;
        current.recentCorrect += entry.correct ? 1 : 0;
      }

      source.set(label, current);
    };

    answerHistory.forEach((entry) => {
      if (entry.artigo) {
        upsertMetric(articleMap, entry.artigo, entry);
      }

      upsertMetric(themeMap, entry.tema, entry);

      if (entry.pitfall) {
        upsertMetric(pitfallMap, entry.pitfall, entry);
      }
    });

    const mapToRows = (source: Map<string, { attempted: number; correct: number; recentAttempted: number; recentCorrect: number }>) =>
      Array.from(source.entries())
        .map(([label, values]) => {
          const accuracy = values.attempted > 0 ? Math.round((values.correct / values.attempted) * 100) : 0;
          const recentAccuracy = values.recentAttempted > 0 ? Math.round((values.recentCorrect / values.recentAttempted) * 100) : accuracy;
          const trend = recentAccuracy - accuracy;

          return {
            label,
            attempted: values.attempted,
            correct: values.correct,
            accuracy,
            recentAttempted: values.recentAttempted,
            recentCorrect: values.recentCorrect,
            recentAccuracy,
            trend,
          };
        })
        .sort((a, b) => a.accuracy - b.accuracy || b.recentAttempted - a.recentAttempted || b.attempted - a.attempted);

    const articleRows = mapToRows(articleMap);
    const themeRows = mapToRows(themeMap);
    const pitfallRows = mapToRows(pitfallMap);

    const errorThemeMap = new Map<string, number>();
    errorNotebook.forEach((entry) => {
      const label = entry.tema || 'Tema não identificado';
      errorThemeMap.set(label, (errorThemeMap.get(label) ?? 0) + 1);
    });

    const smartAlerts = [
      ...themeRows
        .filter((row) => row.attempted >= 3 && row.accuracy <= 69)
        .map((row) => {
          const errorCount = errorThemeMap.get(row.label) ?? 0;
          const recentSignal = row.recentAttempted >= 2 && row.recentAccuracy <= row.accuracy ? 'queda' : 'oscilação';
          const priorityScore =
            (100 - row.accuracy) * 1.4 +
            row.attempted * 3 +
            Math.max(0, 70 - row.recentAccuracy) +
            errorCount * 8;

          return {
            id: `theme-${row.label}`,
            type: 'tema' as const,
            label: row.label,
            title: `Atenção em ${row.label}`,
            summary: `${row.correct}/${row.attempted} acertos (${row.accuracy}%). ${
              row.recentAttempted > 0
                ? `Recorte recente: ${row.recentCorrect}/${row.recentAttempted} (${row.recentAccuracy}%).`
                : 'Sem recorte recente suficiente.'
            }`,
            recommendation:
              row.accuracy <= 49
                ? 'Faça revisão dirigida, volte para a teoria-base e resolva um bloco curto só desse tema hoje.'
                : 'Mantenha o tema sob observação e faça um mini-bloco de reforço antes do próximo simulado.',
            priorityScore,
            tone: row.accuracy <= 49 ? 'high' as const : 'medium' as const,
            badge: recentSignal === 'queda' ? 'Queda recente' : 'Baixa precisão',
            meta: `${errorCount} erro(s) no caderno • ${row.recentAttempted} tentativa(s) recentes`,
          };
        }),
      ...articleRows
        .filter((row) => row.attempted >= 2 && row.accuracy <= 65)
        .slice(0, 3)
        .map((row) => ({
          id: `article-${row.label}`,
          type: 'artigo' as const,
          label: row.label,
          title: `Artigo vulnerável: ${row.label}`,
          summary: `${row.correct}/${row.attempted} acertos (${row.accuracy}%). Este artigo está acima da sua margem média de erro.`,
          recommendation: 'Releia o texto legal e compare duas questões desse artigo para identificar a literalidade que a banca está invertendo.',
          priorityScore: (100 - row.accuracy) * 1.2 + row.attempted * 4,
          tone: row.accuracy <= 40 ? 'high' as const : 'medium' as const,
          badge: 'Lei seca',
          meta: `${row.attempted} tentativa(s) acumuladas`,
        })),
      ...pitfallRows
        .filter((row) => row.attempted >= 2 && row.accuracy <= 60)
        .slice(0, 2)
        .map((row) => ({
          id: `pitfall-${row.label}`,
          type: 'pegadinha' as const,
          label: row.label,
          title: `Pegadinha recorrente: ${row.label}`,
          summary: `${row.correct}/${row.attempted} acertos (${row.accuracy}%). A armadilha continua te punindo mais do que o normal.`,
          recommendation: 'Monte uma regra curta para essa armadilha e revise antes de cada bloco da Bancas.',
          priorityScore: (100 - row.accuracy) * 1.1 + row.attempted * 5,
          tone: 'medium' as const,
          badge: 'Armadilha',
          meta: `${row.attempted} incidência(s) no histórico`,
        })),
    ]
      .sort((a, b) => b.priorityScore - a.priorityScore)
      .slice(0, 4);

    return {
      articleRows,
      weakArticles: articleRows.filter((row) => row.attempted >= 2 && row.accuracy < 100).slice(0, 6),
      strongArticles: [...articleRows].reverse().filter((row) => row.attempted >= 2).slice(0, 4),
      weakThemes: themeRows.filter((row) => row.attempted >= 2).slice(0, 5),
      revisionaryRows: themeRows.filter((row) => row.attempted >= 3 && row.accuracy >= 70 && row.accuracy <= 80).slice(0, 5),
      pitfallRows: pitfallRows.filter((row) => row.attempted >= 1).slice(0, 5),
      radarData: themeRows.slice(0, 6).map((row) => ({ subject: row.label, acerto: row.accuracy, fullMark: 100 })),
      smartAlerts,
    };
  }, [answerHistory, errorNotebook]);

  const normalizeSearchToken = useCallback((value: string) =>
    value
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase(),
  []);

  const findRelatedQuestions = useCallback((topicTitle: string, categoryId?: string, topicContent: ContentItem[] = []) => {
    const categoryAliases:Record<string,string[]> = {
      PREVIDENCIARIO:['seguridade','rgps','benefício','segurado','custeio'],PORTUGUES:['gramática','português'],ETICA:['ética'],
      DIREITO_CONSTITUCIONAL:['constituição'],DIREITO_ADMINISTRATIVO:['servidor','processo administrativo'],INFORMATICA:['informática'],RACIOCINIO_LOGICO:['lógica']
    };

    const topicAliases: Record<string,string[]> = {};

    const stopwords = new Set(['para', 'com', 'das', 'dos', 'nas', 'nos', 'uma', 'umas', 'uns', 'que', 'por', 'sobre', 'entre', 'pela', 'pelas', 'pelos', 'como', 'mais', 'menos', 'suas', 'seus', 'seu', 'sua', 'art', 'lei']);

    const normalizedTitle = normalizeSearchToken(topicTitle);
    const titleTokens = normalizedTitle
      .split(/[^a-z0-9]+/i)
      .filter((word) => word.length > 2 && !stopwords.has(word));

    const contentTokens = topicContent
      .flatMap((item) => normalizeSearchToken(`${cleanDisplayText(item.text)} ${item.moreInfo ?? ''}`).split(/[^a-z0-9]+/i))
      .filter((word) => word.length > 3 && !stopwords.has(word));

    const expandedKeywords = new Set<string>([
      ...titleTokens,
      ...contentTokens,
      ...(categoryId ? categoryAliases[categoryId] ?? [] : []),
      ...(topicAliases[normalizedTitle] ?? []),
    ].map((token) => normalizeSearchToken(token)).filter((token) => token.length > 2));

    const scoreQuestion = (question: Question) => {
      const meta = getQuestionMeta(question);
      const searchableChunks = [
        question.text,
        question.explanation ?? '',
        meta.tema,
        meta.artigo ?? '',
        meta.pitfall ?? '',
        ...(meta.tags ?? []),
      ];
      const searchBase = normalizeSearchToken(searchableChunks.join(' '));
      const sameCategory = !categoryId || question.category === categoryId || getUiCategoryId(question.category) === categoryId;

      let score = sameCategory ? 4 : 0;
      if (categoryId && categoryAliases[categoryId]?.some((alias) => searchBase.includes(normalizeSearchToken(alias)))) {
        score += 3;
      }
      if (searchBase.includes(normalizedTitle)) score += 8;
      if (meta.tema && normalizeSearchToken(meta.tema) === normalizedTitle) score += 8;

      expandedKeywords.forEach((keyword) => {
        if (searchBase.includes(keyword)) score += keyword.length > 7 ? 2 : 1;
      });

      titleTokens.forEach((token) => {
        if (searchBase.includes(token)) score += 2;
      });

      if (topicContent.some((item) => {
        const normalizedItem = normalizeSearchToken(`${cleanDisplayText(item.text)} ${item.moreInfo ?? ''}`);
        const itemTokens = normalizedItem.split(/[^a-z0-9]+/i).filter((word) => word.length > 4 && !stopwords.has(word));
        return itemTokens.some((token) => searchBase.includes(token));
      })) {
        score += 4;
      }

      return { question, score };
    };

    return QUESTIONS
      .filter(q=>q.banca===selectedBanca)
      .map(scoreQuestion)
      .filter(({ score }) => score >= 5)
      .sort((a, b) => b.score - a.score || a.question.id - b.question.id)
      .slice(0, 8)
      .map(({ question }) => question);
  }, [normalizeSearchToken, selectedBanca]);

  const resetQuiz = () => {
    const completedOfficialSimulation = quizMode === 'OFFICIAL';
    setQuizMode('TRAINING');
    setView(completedOfficialSimulation ? 'BANCA_QUESTOES' : 'HOME');
    setSelectedCategory(null);
    setCurrentQuestionIndex(0);
    setScore(0);
    setAnswers([]);
    setShowExplanation(false);
  };

  const aiAssistantContext = useMemo(() => {
    const attempted = stats.totalAttempted;
    const errorThemes = Array.from(new Set(errorNotebook.map((entry) => {
      const question = QUESTIONS.find((item) => item.id === entry.questionId || item.id === entry.id);
      return entry.tema || (question ? getQuestionMeta(question).tema : '');
    }).filter(Boolean))).slice(0, 12) as string[];
    const activeQuestion = currentQuestion ? getQuestionMeta(currentQuestion) : null;

    return {
      tela: view,
      bancoQuestoes: QUESTIONS.length,
      desempenho: {
        respondidas: attempted,
        acertos: stats.totalCorrect,
        percentual: attempted > 0 ? Math.round((stats.totalCorrect / attempted) * 100) : 0,
        sequencia: stats.streak,
      },
      temasComErro: errorThemes,
      questaoAtual: currentQuestion && activeQuestion && !(quizMode==='OFFICIAL' && view==='QUIZ') ? {
        enunciado: currentQuestion.text,
        alternativas: currentQuestion.options,
        resposta: String(currentQuestion.answer),
        tema: activeQuestion.tema,
        explicacao: currentQuestion.explanation,
      } : undefined,
    };
  }, [view, quizMode, stats, errorNotebook, currentQuestion, questionBankStatus.revision]);

  const viewContext = {
    selectedBanca,
    CATEGORIES,
    handleStartQuiz,
    QUESTIONS,
    STUDY_CONTENT: studyContent,
    stats,
    performanceAnalytics,
    getToneByAccuracy,
    getReviewQueue,
    startReviewFromEntries,
    startDueReview,
    errorNotebook,
    studyMastery,
    setStudyMastery,
    studyNotes,
    setStudyNotes,
    setNotification,
    setQuizQuestions,
    setCurrentQuestionIndex,
    setScore,
    setAnswers,
    setShowExplanation,
    setCurrentReviewEntryId,
    setView,
    schedule,
    setSchedule,
    setPlannerEvents,
    plannerEvents,
    seedCycleIntoPlanner,
    exportPlanner,
    importPlanner,
    questionBankOverview,
    plannerDraft,
    setPlannerDraft,
    selectedPlannerDate,
    setSelectedPlannerDate,
    plannerEventsForSelectedDate,
    editingPlannerEventId,
    createPlannerEvent,
    cancelPlannerEdit,
    plannerFilter,
    setPlannerFilter,
    filteredPlannerEvents,
    startEditPlannerEvent,
    togglePlannerEvent,
    deletePlannerEvent,
    addPlannerReviewBlock,
    calendarMonth,
    setCalendarMonth,
    calendarDays,
    PLANNER_TYPE_STYLES,
    searchQuery,
    setSearchQuery,
    searchResults,
    speak,
    openSingleQuestion,
    currentQuestionIndex,
    quizQuestions,
    getQuestionMeta,
    answers,
    handleAnswer,
    formatAnswerLabel,
    difficultyStyles,
    showExplanation,
    handleSRSReview,
    selectedStudyCategoryId,
    setSelectedStudyCategoryId,
    activeRecallMode,
    setActiveRecallMode,
    setMapNodes,
    setMapEdges,
    findRelatedQuestions,
    launchCustomQuiz,
    startOfficialExam,
    revealedItems,
    setRevealedItems,
    cleanDisplayText,
    buildSpeechFriendlyText,
    setErrorNotebook,
    updateErrorNote,
    mapNodes,
    mapEdges,
  };

  return (
    <div className="app-shell min-h-screen bg-slate-50 flex">
      {isSidebarOpen && (
        <button type="button" aria-label="Fechar menu" className="app-sidebar-backdrop lg:hidden" onClick={() => setIsSidebarOpen(false)} />
      )}
      <aside className={`app-sidebar fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="h-full flex flex-col">
          <div className="p-6 border-b border-slate-100">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-200">
                  <Target className="text-white h-6 w-6" />
                </div>
                <div>
                  <h1 className="font-black text-slate-900 text-lg leading-tight">INSS</h1>
                  <p className="text-xs font-bold text-blue-600 tracking-widest uppercase">Técnico • Pré-edital</p>
                </div>
              </div>
              <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden p-1 hover:bg-slate-100 rounded">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-end">
                <span className="text-xs font-black text-slate-500 uppercase tracking-wider">Nível {stats.level}</span>
                <span className="text-xs font-black text-blue-600">{stats.xp} XP</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-blue-600"
                  initial={{ width: 0 }}
                  animate={{ width: `${(stats.xp % 100)}%` }}
                />
              </div>
              <div className="flex items-center gap-2 text-[10px] font-bold text-orange-600">
                <Flame className="h-3 w-3" />
                <span>{stats.streak} dias de ofensiva!</span>
              </div>
            </div>
          </div>

          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            <button onClick={() => { setView('HOME'); setIsSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${view === 'HOME' ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-50'}`}>
              <Home className="w-5 h-5" />
              <span className="font-bold">Início</span>
            </button>
            <button onClick={() => { setView('DASHBOARD'); setIsSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${view === 'DASHBOARD' ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-50'}`}>
              <LayoutDashboard className="w-5 h-5" />
              <span className="font-bold">Dashboard Elite</span>
            </button>
            <button 
              onClick={() => { 
                const due = getReviewQueue(errorNotebook);
                if (due.length > 0) {
                  const questions = due.map(d => QUESTIONS.find(q => q.id === d.questionId)).filter(Boolean) as Question[];
                  if (questions.length > 0) {
                    setQuizQuestions(questions);
                    setCurrentQuestionIndex(0);
                    setScore(0);
                    setAnswers([]);
                    setShowExplanation(false);
                    setCurrentReviewEntryId(due[0]?.id ?? null);
                    setView('SRS_REVIEW');
                  } else {
                    setNotification({ message: 'As questões deste caderno não foram encontradas. Tente responder novas questões.', type: 'warning' });
                  }
                } else {
                  setNotification({ message: 'Nenhum item para revisão hoje! Seu caderno de erros está em dia.', type: 'info' });
                }
                setIsSidebarOpen(false); 
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${view === 'SRS_REVIEW' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              <Brain className="w-5 h-5" />
              <span className="font-bold">Revisão SRS</span>
              {questionBankOverview.dueToday > 0 && (
                <span className="ml-auto inline-flex items-center justify-center rounded-full bg-red-600 text-white text-xs font-bold px-2 py-0.5">
                  {questionBankOverview.dueToday}
                </span>
              )}
            </button>
            <button onClick={() => { setView('SEARCH'); setIsSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${view === 'SEARCH' ? 'bg-slate-100 text-slate-900' : 'text-slate-600 hover:bg-slate-50'}`}>
              <Search className="w-5 h-5" />
              <span className="font-bold">Busca Semântica</span>
            </button>
            <button onClick={() => { setView('BANCA_QUESTOES'); setIsSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${view === 'BANCA_QUESTOES' ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600 hover:bg-slate-50'}`}>
              <FileText className="w-5 h-5" />
              <span className="font-bold">Questões e simulados</span>
            </button>
            <button onClick={() => { setView('PROVAS_INSS'); setIsSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${view === 'PROVAS_INSS' ? 'bg-cyan-50 text-cyan-700' : 'text-slate-600 hover:bg-slate-50'}`}>
              <FileText className="w-5 h-5" />
              <span className="font-bold">Provas mais próximas do INSS</span>
            </button>

            <button onClick={() => { setView('TENDENCIAS'); setIsSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${view === 'TENDENCIAS' ? 'bg-violet-50 text-violet-700' : 'text-slate-600 hover:bg-slate-50'}`}>
              <BarChart3 className="w-5 h-5" />
              <span className="font-bold">Análise de Tendências</span>
            </button>

            <button onClick={() => { setView('CADERNO_ERROS'); setIsSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${view === 'CADERNO_ERROS' ? 'bg-rose-50 text-rose-600' : 'text-slate-600 hover:bg-slate-50'}`}>
              <AlertCircle className="w-5 h-5" />
              <span className="font-bold">Caderno de Erros</span>
            </button>
            <button onClick={() => { setView('CRONOGRAMA'); setIsSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${view === 'CRONOGRAMA' ? 'bg-amber-50 text-amber-600' : 'text-slate-600 hover:bg-slate-50'}`}>
              <Calendar className="w-5 h-5" />
              <span className="font-bold">Cronograma Adaptativo</span>
            </button>
            <button onClick={() => { setView('CONTEUDO'); setIsSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${view === 'CONTEUDO' ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-50'}`}>
              <BookOpen className="w-5 h-5" />
              <span className="font-bold">Central de Estudos</span>
            </button>
            <button onClick={() => { setView('MANUAL'); setIsSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${view === 'MANUAL' ? 'bg-emerald-50 text-emerald-600' : 'text-slate-600 hover:bg-slate-50'}`}>
              <Book className="w-5 h-5" />
              <span className="font-bold">Manual da Banca</span>
            </button>
            {/* Botão de navegação para a nova página de leis. Utilizamos um
                ícone de martelo (Gavel) para remeter à legislação. Ao clicar,
                definimos a view como 'LEIS' e fechamos a sidebar. */}
            <button
              onClick={() => {
                setView('LEIS');
                setIsSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${view === 'LEIS' ? 'bg-purple-50 text-purple-600' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              <Gavel className="w-5 h-5" />
              <span className="font-bold">Leis do Edital</span>
            </button>
          </nav>

          <div className="p-4 border-t border-slate-100">
            <div className="bg-slate-50 p-4 rounded-xl">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Seu Progresso</p>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-bold text-slate-700">Taxa de Acerto</span>
                <span className="text-sm font-bold text-blue-600">
                  {stats.totalAttempted > 0 ? Math.round((stats.totalCorrect / stats.totalAttempted) * 100) : 0}%
                </span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-blue-600 transition-all duration-500" style={{ width: `${stats.totalAttempted > 0 ? (stats.totalCorrect / stats.totalAttempted) * 100 : 0}%` }} />
              </div>
            </div>
            {authenticatedUser && onLogout && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2">
                <div className="min-w-0 flex-1 px-2">
                  <p className="truncate text-[10px] font-black uppercase tracking-wider text-slate-400">Usuário conectado</p>
                  <p className="truncate text-sm font-black text-slate-700">{authenticatedUser.username}</p>
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                  aria-label="Sair do sistema"
                  title="Sair do sistema"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      <main className="app-main flex-1 flex flex-col min-w-0">
        <header className="app-header bg-white border-b border-slate-200 h-16 flex items-center px-4 lg:px-8 sticky top-0 z-40">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-4">
              <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 hover:bg-slate-100 rounded-lg">
                <Menu className="w-6 h-6 text-slate-600" />
              </button>
              <h1 className="font-bold text-slate-800 truncate">
                {view === 'HOME' && 'INSS'}
                {view === 'QUIZ' && (quizMode === 'OFFICIAL' ? (selectedCategory ?? 'Simulado INSS') : `Simulando: ${CATEGORIES.find(c => c.id === selectedCategory)?.name ?? selectedCategory}`)}
                {view === 'RESULTS' && 'Resultado Final'}
                {view === 'CADERNO_ERROS' && 'Caderno de Erros'}
                {view === 'DASHBOARD' && 'Estatísticas de Estudo'}
                {view === 'MANUAL' && 'Manual do Candidato'}
                {view === 'CONTEUDO' && 'Central de Estudos'}
                {view === 'CRONOGRAMA' && 'Cronograma de Estudos'}
                {view === 'LEIS' && 'Leis do Edital'}
                {view === 'BANCA_QUESTOES' && 'Questões e simulados'}
                {view === 'PROVAS_INSS' && 'Provas mais próximas do INSS'}
                {view === 'TENDENCIAS' && 'Análise Científica de Tendências'}
              </h1>
            </div>

            {view === 'QUIZ' && (
              <div className="flex items-center gap-4">
                <div className={`flex items-center gap-2 px-3 py-1 rounded-full font-black text-sm ${stressTimeLeft < 60 ? 'bg-rose-100 text-rose-600 animate-pulse' : 'bg-amber-100 text-amber-600'}`}>
                  <Clock size={16} />
                  <span>{Math.floor(stressTimeLeft / 60)}:{String(stressTimeLeft % 60).padStart(2, '0')}</span>
                </div>
                <div className="hidden sm:block h-2 w-32 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-600 transition-all duration-300" style={{ width: `${(((quizMode === 'OFFICIAL' ? answers.filter(Boolean).length : currentQuestionIndex + 1) / Math.max(quizQuestions.length, 1)) * 100)}%` }} />
                </div>
                <span className="text-sm font-bold text-slate-500">{quizMode === 'OFFICIAL' ? `${answers.filter(Boolean).length}/${quizQuestions.length}` : `${currentQuestionIndex + 1}/${quizQuestions.length}`}</span>
              </div>
            )}
          </div>
        </header>

        <div className={`app-content flex-1 overflow-y-auto ${view === 'CONTEUDO' ? 'p-2 sm:p-3 lg:p-4' : 'p-4 lg:p-8'}`}>
          <div className={`app-content-inner ${['TENDENCIAS', 'CONTEUDO', 'BANCA_QUESTOES', 'QUIZ', 'RESULTS'].includes(view) ? 'max-w-[1600px]' : 'max-w-4xl'} mx-auto w-full min-w-0`}>
            <AnimatePresence>
              {notification && (
                <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className={`mb-4 rounded-2xl border px-4 py-3 text-sm font-bold ${notification.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : notification.type === 'warning' ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-blue-200 bg-blue-50 text-blue-700'}`}>
                  {notification.message}
                </motion.div>
              )}
            </AnimatePresence>
            <AnimatePresence mode="wait">
              {view === 'HOME' && (
                <motion.div key="home" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-8">
                  <label className="flex items-center gap-4 rounded-2xl bg-white p-4 border border-slate-200 font-bold">Padrão de treino<select aria-label="Banca dos treinos" value={selectedBanca} onChange={e=>setSelectedBanca(e.target.value as Board)} className="rounded-xl border border-slate-200 p-3"><option value="CEBRASPE">Cebraspe · Certo/Errado</option><option value="FCC">FCC · A–E</option><option value="FGV">FGV · A–E</option></select></label>

                  <div className="bg-blue-600 rounded-3xl p-8 text-white relative overflow-hidden">
                    <div className="relative z-10">
                      <h2 className="text-3xl font-black mb-2">Pronto para gabaritar?</h2>
                      <p className="text-blue-100 max-w-2xl">Técnico do Seguro Social: sete disciplinas, questões comentadas e revisão pelo seu histórico. Programa de referência: 2022; material revisto em 09/09/2026. Banca e edital futuros ainda não confirmados.</p>
                      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
                          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-100/80">Banco total</p>
                          <p className="mt-1 text-2xl font-black">{questionBankOverview.total}</p>
                        </div>
                        <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
                          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-100/80">Bancas de treino</p>
                          <p className="mt-1 text-2xl font-black">{questionBankOverview.boards}</p>
                        </div>
                        <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
                          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-100/80">Múltipla escolha</p>
                          <p className="mt-1 text-2xl font-black">{questionBankOverview.multipleChoice}</p>
                        </div>
                        <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
                          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-100/80">Revisões hoje</p>
                          <p className="mt-1 text-2xl font-black">{questionBankOverview.dueToday}</p>
                        </div>
                      </div>
                      <div className="mt-5 flex flex-wrap gap-3">
                        <button onClick={handleInstallApp} className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 font-black text-blue-700 transition hover:scale-[1.02] hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-70" disabled={isInstallingApp}>
                          <Download className="h-5 w-5" />
                          {isAppInstalled ? 'APP instalado' : isInstallingApp ? 'Instalando...' : 'Instalar APP'}
                        </button>
                        <button onClick={startHardcoreMode} className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-slate-900/30 px-5 py-3 font-black text-white transition hover:scale-[1.02] hover:bg-slate-900/40">
                          <Brain className="h-5 w-5" />
                          Treino intensivo
                        </button>
                        <button onClick={startOfficialExam} className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-emerald-500 px-5 py-3 font-black text-white transition hover:scale-[1.02] hover:bg-emerald-600">
                          <FileText className="h-5 w-5" />
                          Escolher entre os 12 simulados
                        </button>
                        <div className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-blue-50">
                          Funciona no celular e no computador, com atalho na tela inicial e destaque para armadilhas recorrentes da banca.
                        </div>
                      </div>
                    </div>
                    <Trophy className="absolute -right-8 -bottom-8 w-48 h-48 text-blue-500 opacity-20 rotate-12" />
                  </div>

                  <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                      <div>
                        <h3 className="text-lg font-black text-slate-900">Backup do progresso</h3>
                        <p className="mt-1 text-sm text-slate-500">Exporte ou restaure seu histórico, caderno de erros, cronograma e estatísticas em um único arquivo.</p>
                      </div>
                      <div className="flex flex-wrap gap-3">
                        <button onClick={exportFullBackup} className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-black text-white transition hover:bg-blue-600">
                          <Download className="h-4 w-4" />
                          Exportar backup
                        </button>
                        <button onClick={() => backupInputRef.current?.click()} className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 px-4 py-3 text-sm font-black text-slate-700 transition hover:border-blue-200 hover:bg-blue-50">
                          <Share2 className="h-4 w-4" />
                          Restaurar backup
                        </button>
                        <input ref={backupInputRef} type="file" accept="application/json,.json" className="hidden" onChange={(event) => {
                          importFullBackup(event.target.files?.[0] ?? null);
                          event.currentTarget.value = '';
                        }} />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-all group">
                      <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white mb-4 shadow-lg shadow-blue-200 group-hover:scale-110 transition-transform">
                        <Zap size={24} />
                      </div>
                      <h3 className="text-lg font-black text-slate-900 mb-1">12 simulados autorais de treinamento</h3>
                      <p className="text-slate-500 text-xs mb-4">Quatro cadernos por banca. Cebraspe com 50 itens básicos e 70 específicos; FCC e FGV com matrizes pedagógicas próprias.</p>
                      <div className="mb-4 flex flex-wrap gap-2 text-[10px] font-black uppercase tracking-widest">
                        <span className="rounded-full bg-blue-50 px-2 py-1 text-blue-700">{questionBankOverview.tricky} pegadinhas</span>
                        <span className="rounded-full bg-slate-100 px-2 py-1 text-slate-600">{questionBankOverview.multipleChoice} múltipla escolha</span>
                        <span className="rounded-full bg-emerald-50 px-2 py-1 text-emerald-700">Cebraspe: 50+70</span>
                      </div>
                      <button onClick={startOfficialExam} className="w-full bg-slate-900 text-white py-3 rounded-xl font-black text-sm hover:bg-blue-600 transition-all">
                        Abrir catálogo dos 12 simulados
                      </button>
                    </div>

                    {CATEGORIES.map((category) => (
                      <button key={category.id} onClick={() => handleStartQuiz(category.id)} className="group bg-white p-6 rounded-3xl border border-slate-200 hover:border-blue-500 hover:shadow-xl hover:shadow-blue-500/10 transition-all text-left relative overflow-hidden">
                        <div className={`w-12 h-12 ${category.color} rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                          <category.icon className="w-6 h-6 text-white" />
                        </div>
                        <h3 className="font-bold text-slate-900 text-lg mb-1">{category.name}</h3>
                        <p className="text-sm text-slate-500">{`${getCategoryQuestionCount(category.id)} Questões cadastradas`}</p>
                        <ChevronRight className="absolute right-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}

              {view === 'QUIZ' && currentQuestion && (
                <motion.div key="quiz" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
                  <div className={quizMode === 'OFFICIAL' ? 'exam-workspace' : ''}>
                    <div className="exam-main-card space-y-3">
                    {quizMode === 'OFFICIAL' && (
                      <div className="exam-mode-strip">
                        <span><ClipboardCheck className="h-4 w-4" /> Modo prova: gabarito oculto até a entrega</span>
                        <span>{currentQuestionIndex < OFFICIAL_GENERAL_COUNT ? 'Conhecimentos gerais' : 'Conhecimentos específicos'} · {activeSimulation?.banca}</span>
                      </div>
                    )}
                    <div className="bg-white p-5 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="px-3 py-1 bg-slate-100 text-slate-600 text-xs font-bold rounded-full uppercase tracking-wider">{currentQuestion.source}</span>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-widest ${difficultyStyles[getQuestionMeta(currentQuestion).difficulty]}`}>{getQuestionMeta(currentQuestion).difficulty}</span>
                        <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest ${currentQuestion.type === 'MULTIPLA_ESCOLHA' ? 'bg-violet-50 text-violet-700' : 'bg-emerald-50 text-emerald-700'}`}>{currentQuestion.type === 'MULTIPLA_ESCOLHA' ? 'Múltipla escolha' : 'Certo/Errado'}</span>
                        <span className="rounded-full bg-blue-50 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-blue-700">{getQuestionMeta(currentQuestion).tema}</span>
                        {getQuestionMeta(currentQuestion).artigo && quizMode !== 'OFFICIAL' && (
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-slate-700">{getQuestionMeta(currentQuestion).artigo}</span>
                        )}
                      </div>
                    </div>
                    
                    {currentQuestion.supportText && (
                      <div className="rounded-3xl border border-amber-300 bg-amber-50 px-6 py-5">
                        <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-700">{currentQuestion.supportTitle ?? 'Texto de apoio'}</p>
                        <p className="mt-3 text-base leading-8 text-slate-700">{currentQuestion.supportText}</p>
                      </div>
                    )}

                    <p className="whitespace-pre-line text-xl text-slate-800 font-medium leading-relaxed">{currentQuestion.text}</p>

                    {!showExplanation ? (
                      currentQuestion.type === 'MULTIPLA_ESCOLHA' ? (
                        <div className="grid grid-cols-1 gap-4 pt-4">
                          {(currentQuestion.options ?? []).map((option, idx) => (
                            <button
                              key={idx}
                              onClick={() => handleAnswer(option)}
                              className={`rounded-2xl border-2 border-slate-100 bg-slate-50 p-5 text-left font-bold text-slate-700 transition-all hover:border-blue-500 hover:bg-blue-50 ${quizMode === 'OFFICIAL' && answers[currentQuestionIndex]?.userChoice === option ? 'exam-option-selected' : ''}`}
                            >
                              <span className="mr-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-sm text-blue-700">{String.fromCharCode(65 + idx)}</span>
                              {option}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-4 pt-4">
                          <button onClick={() => handleAnswer(true)} aria-pressed={answers[currentQuestionIndex]?.userChoice === true} className={`p-6 rounded-2xl border-2 border-slate-100 hover:border-emerald-500 hover:bg-emerald-50 transition-all group ${answers[currentQuestionIndex]?.userChoice === true ? "exam-option-selected" : ""}`}>
                            <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                            </div>
                            <span className="block text-center font-bold text-slate-700">CERTO</span>
                          </button>
                          <button onClick={() => handleAnswer(false)} aria-pressed={answers[currentQuestionIndex]?.userChoice === false} className={`p-6 rounded-2xl border-2 border-slate-100 hover:border-rose-500 hover:bg-rose-50 transition-all group ${answers[currentQuestionIndex]?.userChoice === false ? "exam-option-selected" : ""}`}>
                            <div className="w-12 h-12 bg-rose-100 rounded-xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                              <XCircle className="w-6 h-6 text-rose-600" />
                            </div>
                            <span className="block text-center font-bold text-slate-700">ERRADO</span>
                          </button>
                        </div>
                      )
                    ) : (
                      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`p-6 rounded-2xl ${answers[answers.length - 1].correct ? 'bg-emerald-50 border border-emerald-100' : 'bg-rose-50 border border-rose-100'}`}>
                        <div className="flex items-start gap-4">
                          <div className={`p-2 rounded-lg ${answers[answers.length - 1].correct ? 'bg-emerald-500' : 'bg-rose-500'}`}>
                            {answers[answers.length - 1].correct ? <CheckCircle2 className="w-5 h-5 text-white" /> : <XCircle className="w-5 h-5 text-white" />}
                          </div>
                          <div className="space-y-4 flex-1">
                            <h4 className={`font-bold ${answers[answers.length - 1].correct ? 'text-emerald-900' : 'text-rose-900'}`}>{answers[answers.length - 1].correct ? 'Você acertou!' : 'Você errou!'}</h4>
                            <div className="grid gap-3 md:grid-cols-2">
                              <div className="rounded-2xl bg-white/70 p-4">
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Sua resposta</p>
                                <p className="mt-1 font-bold text-slate-700">{formatAnswerLabel(currentQuestion, answers[answers.length - 1].userChoice)}</p>
                              </div>
                              <div className="rounded-2xl bg-white/70 p-4">
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Gabarito</p>
                                <p className="mt-1 font-bold text-slate-700">{formatAnswerLabel(currentQuestion, currentQuestion.answer)}</p>
                              </div>
                            </div>
                            <p className="text-sm text-slate-600 leading-relaxed">{currentQuestion.explanation}</p><QuestionVariants question={currentQuestion} />
                            <div className="grid gap-3 md:grid-cols-2">
                              <div className="rounded-2xl bg-blue-50 p-4">
                                <p className="text-[10px] font-black uppercase tracking-widest text-blue-500">Leitura rápida</p>
                                <p className="mt-2 text-sm text-slate-700">{getQuestionMeta(currentQuestion).comentario.simples}</p>
                              </div>
                              <div className="rounded-2xl bg-purple-50 p-4">
                                <p className="text-[10px] font-black uppercase tracking-widest text-purple-500">Leitura técnica</p>
                                <p className="mt-2 text-sm text-slate-700">{getQuestionMeta(currentQuestion).comentario.tecnico}</p>
                              </div>
                              <div className="rounded-2xl bg-amber-50 p-4">
                                <p className="text-[10px] font-black uppercase tracking-widest text-amber-500">Pegadinha da banca</p>
                                <p className="mt-2 text-sm text-slate-700">{getQuestionMeta(currentQuestion).comentario.pegadinha}</p>
                              </div>
                              <div className="rounded-2xl bg-emerald-50 p-4">
                                <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500">Dica de prova</p>
                                <p className="mt-2 text-sm text-slate-700">{getQuestionMeta(currentQuestion).comentario.dicaProva}</p>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-3">
                              {getQuestionMeta(currentQuestion).pitfall && (
                                <span className="rounded-full bg-amber-100 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-amber-700">Pegadinha: {showExplanation ? getQuestionMeta(currentQuestion).pitfall : 'Leia todas as condições do item.'}</span>
                              )}
                              <button onClick={handleNextQuestion} className="mt-1 bg-slate-900 text-white px-6 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-slate-800 transition-colors">
                                Próxima Questão
                                <ChevronRight className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </div>
                  {quizMode === 'OFFICIAL' && (
                    <div className="exam-question-actions">
                      <button type="button" onClick={toggleQuestionFlag} className={flaggedQuestionIds.has(currentQuestion.id) ? 'marked' : ''}>
                        <Flag className="h-4 w-4" />
                        {flaggedQuestionIds.has(currentQuestion.id) ? 'Revisão marcada' : 'Marcar para revisar'}
                      </button>
                      <div>
                        <button type="button" disabled={!answers[currentQuestionIndex]} onClick={() => setAnswers(current => { const next=[...current]; delete next[currentQuestionIndex]; return next; })} className="disabled:opacity-40">Deixar em branco</button>
                        <button type="button" onClick={() => goToQuizQuestion(currentQuestionIndex - 1)} disabled={currentQuestionIndex === 0} className="disabled:cursor-not-allowed disabled:opacity-40">
                          <ChevronLeft className="h-4 w-4" /> Anterior
                        </button>
                        <button type="button" onClick={() => goToQuizQuestion(currentQuestionIndex + 1)} disabled={currentQuestionIndex === quizQuestions.length - 1} className="primary disabled:cursor-not-allowed disabled:opacity-40">
                          Próxima <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}
                    </div>

                    {quizMode === 'OFFICIAL' && (
                      <aside className="exam-navigator">
                        <header>
                          <div><strong>Folha de navegação</strong><span>{answers.filter(Boolean).length} de {quizQuestions.length} respondidas</span></div>
                          <span className="rounded-lg bg-blue-50 px-2 py-1 text-[10px] font-black text-blue-700">{flaggedQuestionIds.size} revisão</span>
                        </header>
                        <div className="exam-question-grid">
                          <span className="exam-section-label">{`Gerais · 1 a ${OFFICIAL_GENERAL_COUNT}`}</span>
                          {quizQuestions.slice(0, OFFICIAL_GENERAL_COUNT).map((question, index) => (
                            <button
                              type="button"
                              key={question.id}
                              onClick={() => goToQuizQuestion(index)}
                              aria-label={`Ir para a questão ${index + 1}`}
                              className={`${answers[index] ? 'answered' : ''} ${flaggedQuestionIds.has(question.id) ? 'flagged' : ''} ${currentQuestionIndex === index ? 'current' : ''}`}
                            >{index + 1}</button>
                          ))}
                          <span className="exam-section-label">{`Específicos · ${OFFICIAL_GENERAL_COUNT+1} a ${quizQuestions.length}`}</span>
                          {quizQuestions.slice(OFFICIAL_GENERAL_COUNT).map((question, offset) => {
                            const index = offset + OFFICIAL_GENERAL_COUNT;
                            return (
                              <button
                                type="button"
                                key={question.id}
                                onClick={() => goToQuizQuestion(index)}
                                aria-label={`Ir para a questão ${index + 1}`}
                                className={`${answers[index] ? 'answered' : ''} ${flaggedQuestionIds.has(question.id) ? 'flagged' : ''} ${currentQuestionIndex === index ? 'current' : ''}`}
                              >{index + 1}</button>
                            );
                          })}
                        </div>
                        <div className="exam-legend"><span className="done"><i /> respondida</span><span className="review"><i /> revisar</span><span><i /> em branco</span></div>
                        <button type="button" className="exam-submit" onClick={() => submitOfficialSimulation(false)}>Entregar simulado</button>
                      </aside>
                    )}
                  </div>
                </motion.div>
              )}

              {view === 'RESULTS' && (
                <motion.div key="results" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white p-12 rounded-3xl border border-slate-200 shadow-xl text-center space-y-8">
                  <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                    <Trophy className="w-12 h-12 text-blue-600" />
                  </div>
                  
                  <div className="space-y-2">
                    <h2 className="text-3xl font-black text-slate-900">Simulado Concluído!</h2>
                    <p className="text-slate-500">Confira seu desempenho nesta rodada.</p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div className="p-6 bg-slate-50 rounded-2xl">
                      <p className="text-sm font-bold text-slate-400 uppercase">Acertos</p>
                      <p className="text-3xl font-black text-emerald-600">{answers.filter(a => a?.correct).length}</p>
                      
                    </div>
                    <div className="p-6 bg-slate-50 rounded-2xl">
                      <p className="text-sm font-bold text-slate-400 uppercase">Erros</p>
                      <p className="text-3xl font-black text-rose-600">{answers.filter(a => a && !a.correct).length}</p>
                      
                    </div>
                    <div className="p-6 bg-slate-50 rounded-2xl">
                      <p className="text-sm font-bold text-slate-400 uppercase">Em branco</p>
                      <p className="text-3xl font-black text-slate-600">{quizQuestions.length - answers.filter(Boolean).length}</p>
                      
                    </div>
                  </div>

                  {quizMode === 'OFFICIAL' && <div className="rounded-3xl bg-slate-50 p-5 text-left space-y-3">
                    <p className="text-xl font-black">Nota líquida: {calculateOfficialObjectiveScore()}/{quizQuestions.length}</p>
                    <p>Gerais: {calculateOfficialSectionScores().general}/{OFFICIAL_GENERAL_COUNT} · Específicos: {calculateOfficialSectionScores().specific}/{OFFICIAL_SPECIFIC_COUNT}</p>
                    <p>{summarizeExam(quizQuestions,answers,activeSimulation?.historicalMatrix ?? false)}</p>
                  </div>}
                  <details className="text-left rounded-2xl border border-slate-200 p-4"><summary className="cursor-pointer font-bold">Conferir gabaritos, comentários e versões nas três bancas</summary>
                    <div className="space-y-4 mt-4">{quizQuestions.map((q,index)=><details key={q.id} className="rounded-xl bg-slate-50 p-4"><summary className="cursor-pointer font-bold">{index+1}. {q.tema} · {answers.find(a=>a?.id===q.id)?.correct ? 'Acerto' : answers.find(a=>a?.id===q.id) ? 'Erro' : 'Em branco'}</summary><p className="whitespace-pre-line mt-3">{q.text}</p><p className="font-bold mt-3">Gabarito: {formatAnswerLabel(q,q.answer)}</p><p className="mt-2">{q.explanation}</p><QuestionVariants question={q} /></details>)}</div>
                  </details>

                  <div className="pt-4 flex flex-col sm:flex-row gap-4 justify-center">
                    <button onClick={resetQuiz} className="bg-blue-600 text-white px-8 py-3 rounded-2xl font-bold hover:bg-blue-700 transition-all flex items-center justify-center gap-2">
                      <RotateCcw className="w-5 h-5" />
                      Novo Simulado
                    </button>
                    <button onClick={() => setView('CADERNO_ERROS')} className="bg-rose-50 text-rose-600 px-8 py-3 rounded-2xl font-bold hover:bg-rose-100 transition-all flex items-center justify-center gap-2">
                      <AlertCircle className="w-5 h-5" />
                      Ver Erros
                    </button>
                  </div>
                </motion.div>
              )}

              {view === 'BANCA_QUESTOES' && <BankPracticeView board={selectedBanca} onBoard={setSelectedBanca} questions={QUESTIONS} categories={CATEGORIES} onSimulation={startOfficialSimulation} onMixed={startBoardMixedExam} onCategory={startBoardByCategory} />}

              {view === 'PROVAS_INSS' && (
                <Suspense fallback={<div className="rounded-3xl border border-slate-200 bg-white p-8 text-sm font-bold text-slate-500">Carregando provas próximas...</div>}>
                  <ClosestExamsView />
                </Suspense>
              )}
              {view === 'TENDENCIAS' && (
                <Suspense fallback={<div className="rounded-3xl border border-slate-200 bg-white p-8 text-sm font-bold text-slate-500">Calculando tendências longitudinais...</div>}>
                  <TrendAnalysisView onTrainTopic={startTrendTopicQuiz} />
                </Suspense>
              )}
              {view === 'DASHBOARD' && (<Suspense fallback={<div className="rounded-3xl border border-slate-200 bg-white p-8 text-sm font-bold text-slate-500">Carregando painel...</div>}><DashboardView ctx={viewContext} /></Suspense>)}
              {view === 'CRONOGRAMA' && (<Suspense fallback={<div className="rounded-3xl border border-slate-200 bg-white p-8 text-sm font-bold text-slate-500">Carregando planejador...</div>}><ScheduleView ctx={viewContext} /></Suspense>)}
              {view === 'MANUAL' && (<Suspense fallback={<div className="rounded-3xl border border-slate-200 bg-white p-8 text-sm font-bold text-slate-500">Carregando manual...</div>}><ManualView ctx={viewContext} /></Suspense>)}
              {view === 'SEARCH' && (<Suspense fallback={<div className="rounded-3xl border border-slate-200 bg-white p-8 text-sm font-bold text-slate-500">Carregando busca...</div>}><SearchView ctx={viewContext} /></Suspense>)}
              {view === 'SRS_REVIEW' && (<Suspense fallback={<div className="rounded-3xl border border-slate-200 bg-white p-8 text-sm font-bold text-slate-500">Carregando revisão...</div>}><ReviewView ctx={viewContext} /></Suspense>)}
              {view === 'CONTEUDO' && (<Suspense fallback={<div className="rounded-3xl border border-slate-200 bg-white p-8 text-sm font-bold text-slate-500">Carregando conteúdo...</div>}><ContentView ctx={viewContext} /></Suspense>)}
              {view === 'CADERNO_ERROS' && (<Suspense fallback={<div className="rounded-3xl border border-slate-200 bg-white p-8 text-sm font-bold text-slate-500">Carregando caderno...</div>}><ErrorsView ctx={viewContext} /></Suspense>)}
              {view === 'MAPA_MENTAL' && (<Suspense fallback={<div className="rounded-3xl border border-slate-200 bg-white p-8 text-sm font-bold text-slate-500">Carregando mapa mental...</div>}><MindMapView ctx={viewContext} /></Suspense>)}
              {view === 'LEIS' && (
                <Suspense
                  fallback={
                    <div className="rounded-3xl border border-slate-200 bg-white p-8 text-sm font-bold text-slate-500">
                      Carregando leis...
                    </div>
                  }
                >
                  <LawsView />
                </Suspense>
              )}
            </AnimatePresence>
          </div>
        </div>
        
        {view !== 'CONTEUDO' && !(view==='QUIZ' && quizMode==='OFFICIAL') && <AIAssistant context={aiAssistantContext} />}

        {showDailyReviewGate && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} data-modal-root="true" role="dialog" aria-modal="true" className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/65 p-4">
            <motion.div initial={{ opacity: 0, scale: 0.96, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: 12 }} className="w-full max-w-2xl rounded-[2rem] border border-slate-200 bg-white p-8 shadow-2xl">
              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
                  <Brain className="h-7 w-7" />
                </div>
                <div className="flex-1 space-y-4">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.24em] text-amber-500">Revisão diária obrigatória</p>
                    <h3 className="mt-2 text-2xl font-black text-slate-900">Seu caderno de erros precisa abrir antes do resto.</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">Há {getReviewQueue(errorNotebook).length} item(ns) vencido(s) hoje. O sistema prioriza Anki/diária para impedir acúmulo e travamento de desempenho.</p>
                  </div>
                  <div className="grid gap-3 rounded-2xl border border-amber-100 bg-amber-50 p-4 text-sm text-slate-700 md:grid-cols-3">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-600">1</p>
                      <p className="mt-1 font-bold text-slate-900">Revisar vencidas</p>
                      <p className="mt-1 text-xs text-slate-500">Ataque primeiro o que já está atrasado.</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-600">2</p>
                      <p className="mt-1 font-bold text-slate-900">Registrar o erro real</p>
                      <p className="mt-1 text-xs text-slate-500">Só entra no caderno o que realmente drena ponto.</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-600">3</p>
                      <p className="mt-1 font-bold text-slate-900">Voltar ao fluxo</p>
                      <p className="mt-1 text-xs text-slate-500">Depois disso, teoria, cronograma e simulados rendem mais.</p>
                    </div>
                  </div>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <button onClick={() => {
                      const started = startDueReview();
                      if (started) {
                        setDailyReviewDismissedDate(todayKey);
                        setShowDailyReviewGate(false);
                      }
                    }} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-black text-white transition hover:bg-blue-600">
                      <Clock className="h-4 w-4" />
                      Revisar agora
                    </button>
                    <button onClick={() => {
                      setDailyReviewDismissedDate(todayKey);
                      setShowDailyReviewGate(false);
                    }} className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 px-5 py-3 text-sm font-black text-slate-700 transition hover:bg-slate-50">
                      Lembrar depois
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}

        {isSelectingTime && (
          <div data-modal-root="true" role="dialog" aria-modal="true" className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
            <div className="bg-white p-8 rounded-3xl shadow-2xl w-full max-w-md">
              <h2 className="text-2xl font-black text-slate-900 mb-6 text-center">Quanto tempo de treino?</h2>
              <div className="grid grid-cols-2 gap-4">
                {[30, 60, 90, 120].map(duration => (
                  <button key={duration} onClick={() => startQuiz(duration)} className="p-6 bg-slate-50 hover:bg-blue-600 hover:text-white rounded-2xl border border-slate-100 transition-all font-black text-lg">
                    {duration} min
                  </button>
                ))}
              </div>
              <button onClick={() => setIsSelectingTime(false)} className="w-full mt-6 text-slate-400 font-bold hover:text-slate-600">Cancelar</button>
            </div>
          </div>
        )}

        <AnimatePresence>
          {notification && (
            <motion.div initial={{ opacity: 0, y: 50, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, y: 20, x: '-50%' }} className="fixed bottom-8 left-1/2 z-[100] px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 min-w-[320px] bg-slate-900 text-white border border-slate-800">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${notification.type === 'success' ? 'bg-emerald-500' : notification.type === 'warning' ? 'bg-rose-500' : 'bg-blue-500'}`}>
                {notification.type === 'success' ? <CheckCircle2 size={20} /> : notification.type === 'warning' ? <AlertTriangle size={20} /> : <Info size={20} />}
              </div>
              <div>
                <p className="font-bold text-sm">{notification.message}</p>
              </div>
              <button onClick={() => setNotification(null)} className="ml-auto p-1 hover:bg-white/10 rounded-lg">
                <X size={16} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
