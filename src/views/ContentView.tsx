import INSS_SOURCES from '../data/inssSources.json';
import { useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookMarked,
  BookOpen,
  Brain,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleDot,
  Clock3,
  ExternalLink,
  FileQuestion,
  Files,
  Focus,
  Gavel,
  GraduationCap,
  Layers3,
  Library,
  ListChecks,
  NotebookPen,
  PanelLeftClose,
  PanelRightClose,
  RotateCcw,
  Scale,
  Search,
  Target,
} from 'lucide-react';
import type { Question } from '../data/questions';
import {
  INSS_LEGISLATIVE_CUTOFF,
  INSS_STUDY_MICROTHEME_TOTAL,
  INSS_STUDY_MODULES,
  INSS_STUDY_SOURCE_TOTALS,
  INSS_STUDY_TOPIC_TOTAL,
  getStudyModule,
  type StudyModule,
  type StudyTopic,
} from '../data/inssStudyGuide';

type Stats = {
  totalAttempted: number;
  totalCorrect: number;
  streak: number;
  categoryStats: Record<string, { attempted: number; correct: number }>;
};

type ErrorEntry = { tema?: string; questionId?: number; id?: number };

type ContentViewContext = {
  QUESTIONS: Question[];
  stats: Stats;
  errorNotebook: ErrorEntry[];
  studyMastery: Record<string, Mastery>;
  setStudyMastery: Dispatch<SetStateAction<Record<string, Mastery>>>;
  studyNotes: Record<string, string>;
  setStudyNotes: Dispatch<SetStateAction<Record<string, string>>>;
  questionBankOverview: { total: number; dueToday: number };
  launchCustomQuiz: (questions: unknown[], amount?: number, categoryId?: string) => void;
  selectedBanca: string;
  setNotification: (value: { message: string; type: 'success' | 'warning' | 'info' } | null) => void;
};

type ReaderTab = 'RESUMO' | 'AULA' | 'LEI' | 'QUESTOES' | 'MAPA' | 'FONTES';
type Mastery = 'NOVO' | 'REVISAR' | 'DOMINADO';

const priorityOrder = { 'MÁXIMA': 0, 'ALTA': 1, 'MÉDIA': 2 } as const;

const normalize = (value: string) => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/\s+/g, ' ')
  .trim();

const moduleQuestionPool = (module: StudyModule, questions: Question[]) => (
  questions.filter((question) => module.categoryIds.includes(question.category))
);

const questionText = (question: Question) => normalize([
  question.text,
  question.supportText ?? '',
  question.explanation ?? '',
  question.tema ?? '',
  question.artigo ?? '',
  ...(question.tags ?? []),
].join(' '));

const topicQuestionPool = (module:StudyModule,topic:StudyTopic,questions:Question[]) => questions.filter(q=>q.topicId===topic.id);

const masteryLabel: Record<Mastery, string> = {
  NOVO: 'Ainda não estudei',
  REVISAR: 'Preciso revisar',
  DOMINADO: 'Domino o tópico',
};

export default function ContentView({ ctx }: { ctx: ContentViewContext }) {
  const [moduleId, setModuleId] = useState('PREVIDENCIARIO');
  const [topicId, setTopicId] = useState('');
  const [readerTab, setReaderTab] = useState<ReaderTab>('AULA');
  const [query, setQuery] = useState('');
  const [leftRailOpen, setLeftRailOpen] = useState(true);
  const [rightRailOpen, setRightRailOpen] = useState(true);
  const mastery = ctx.studyMastery;
  const notes = ctx.studyNotes;
  const [revealedFlashcards, setRevealedFlashcards] = useState<Set<number>>(() => new Set());

  const activeModule = getStudyModule(moduleId);
  const activeTopic = activeModule.topics.find((item) => item.id === topicId) ?? activeModule.topics[0];
  const activeTopicKey = `${activeModule.id}:${activeTopic.id}`;
  const activeMastery = mastery[activeTopicKey] ?? 'NOVO';
  const focusMode = !leftRailOpen && !rightRailOpen;

  const overallAccuracy = ctx.stats.totalAttempted
    ? Math.round((ctx.stats.totalCorrect / ctx.stats.totalAttempted) * 100)
    : 0;

  const moduleMetrics = useMemo(() => INSS_STUDY_MODULES.map((module) => {
    const categoryStats = module.categoryIds.reduce((total, categoryId) => {
      const current = ctx.stats.categoryStats[categoryId] ?? { attempted: 0, correct: 0 };
      return { attempted: total.attempted + current.attempted, correct: total.correct + current.correct };
    }, { attempted: 0, correct: 0 });
    const mastered = module.topics.filter((item) => mastery[`${module.id}:${item.id}`] === 'DOMINADO').length;
    return {
      ...module,
      attempted: categoryStats.attempted,
      accuracy: categoryStats.attempted ? Math.round((categoryStats.correct / categoryStats.attempted) * 100) : 0,
      bank: moduleQuestionPool(module, ctx.QUESTIONS).length,
      mastery: Math.round((mastered / module.topics.length) * 100),
    };
  }), [ctx.QUESTIONS, ctx.stats.categoryStats, mastery]);

  const searchResults = useMemo(() => {
    const cleanQuery = normalize(query);
    if (!cleanQuery) return [];
    return INSS_STUDY_MODULES.flatMap((module) => module.topics
      .filter((item) => normalize([
        module.name,
        module.summary,
        
        item.title,
        item.objective,
        ...item.essentials,
        ...item.distinctions,
        ...item.questionPatterns,
        ...item.lessonBlocks.flatMap((block) => [block.title, block.explanation, ...block.points]),
        ...module.materialCatalog.map((entry) => `${entry.title} ${entry.scope}`),
      ].join(' ')).includes(cleanQuery))
      .map((item) => ({ module, topic: item })));
  }, [query]);

  const activeMetric = moduleMetrics.find((module) => module.id === activeModule.id) ?? moduleMetrics[0];
  const activeModuleQuestions = useMemo(
    () => moduleQuestionPool(activeModule, ctx.QUESTIONS),
    [activeModule, ctx.QUESTIONS],
  );
  const activeTopicQuestions = useMemo(
    () => topicQuestionPool(activeModule, activeTopic, ctx.QUESTIONS),
    [activeModule, activeTopic, ctx.QUESTIONS],
  );
  const activeDifficulty = useMemo(() => activeTopicQuestions.reduce((total, question) => {
    const key = question.difficulty ?? 'MÉDIO';
    total[key] += 1;
    return total;
  }, { 'FÁCIL': 0, 'MÉDIO': 0, 'DIFÍCIL': 0 }), [activeTopicQuestions]);
  const errorIds = useMemo(() => new Set(ctx.errorNotebook
    .map((entry) => entry.questionId ?? entry.id)
    .filter((value): value is number => typeof value === 'number')), [ctx.errorNotebook]);
  const activeErrorCount = activeTopicQuestions.filter((question) => errorIds.has(question.id)).length;
  const masteredTopics = Object.values(mastery).filter((status) => status === 'DOMINADO').length;
  const totalCoverage = Math.round((masteredTopics / INSS_STUDY_TOPIC_TOTAL) * 100);
  const sourceIds = new Set(activeTopic.sourceIds);
  const sessionTheory = Math.max(3, Math.round(activeTopic.estimatedMinutes * 0.5));
  const sessionPractice = Math.max(2, Math.round(activeTopic.estimatedMinutes * 0.25));
  const sessionReview = Math.max(1, activeTopic.estimatedMinutes - sessionTheory - sessionPractice);
  const lowestPerformanceModule = [...moduleMetrics]
    .filter((module) => module.block !== 'MÉTODO' && module.attempted > 0)
    .sort((left, right) => left.accuracy - right.accuracy || priorityOrder[left.priority] - priorityOrder[right.priority])[0];

  const selectTopic = (nextModule: StudyModule, nextTopic: StudyTopic, tab: ReaderTab = readerTab) => {
    setModuleId(nextModule.id);
    setTopicId(nextTopic.id);
    setReaderTab(tab);
    setRevealedFlashcards(new Set());
  };

  const selectModule = (nextModule: StudyModule) => selectTopic(nextModule, nextModule.topics[0], 'AULA');

  const setTopicMastery = (status: Mastery) => {
    ctx.setStudyMastery((current) => ({ ...current, [activeTopicKey]: status }));
  };

  const practice = (amount: number, topicOnly = true) => {
    const candidates = (topicOnly ? activeTopicQuestions : activeModuleQuestions).filter(q=>q.banca===ctx.selectedBanca);
    if (!candidates.length) {
      ctx.setNotification({ message: 'Não há questões disponíveis para esta trilha.', type: 'warning' });
      return;
    }
    const selected = candidates.slice(0, amount);
    ctx.launchCustomQuiz(selected, Math.max(5, selected.length * 2), activeModule.categoryIds[0]);
  };

  const toggleFocus = () => {
    const nextFocus = !focusMode;
    setLeftRailOpen(!nextFocus);
    setRightRailOpen(!nextFocus);
  };

  return (
    <motion.div
      key="study-center"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="study-center"
    >
      <section className="study-command-bar">
        <div className="study-command-copy">
          <span className="study-kicker"><Target className="h-4 w-4" /> Central de Estudos INSS</span>
          <h1>Programa de referência, organizado para estudar.</h1>
          <p>Do conteúdo completo ao treino: teoria, lei, caso, revisão ativa e fontes rastreáveis do Técnico do Seguro Social.</p>
        </div>
        <div className="study-command-matrix" aria-label="Matriz da prova">
          <div><strong>50</strong><span>básicos · Cebraspe 2022</span></div>
          <div><strong>70</strong><span>específicos · Cebraspe 2022</span></div>
          <div><strong>+1 / −1</strong><span>nota líquida · Cebraspe</span></div>
          <div><strong>3 bancas</strong><span>preparação objetiva</span></div>
        </div>
      </section>

      <section className="study-source-strip" aria-label="Cobertura editorial">
        <span><Files className="h-4 w-4" /><strong>{INSS_STUDY_SOURCE_TOTALS.sources}</strong> fontes</span>
        <span><BookOpen className="h-4 w-4" /><strong>{INSS_STUDY_TOPIC_TOTAL}</strong> núcleos</span>
        <span><GraduationCap className="h-4 w-4" /><strong>{INSS_STUDY_TOPIC_TOTAL}</strong> unidades</span>
        <span><Layers3 className="h-4 w-4" /><strong>{INSS_STUDY_MICROTHEME_TOTAL}</strong> microtemas</span>
        <span><FileQuestion className="h-4 w-4" /><strong>{ctx.questionBankOverview.total || ctx.QUESTIONS.length}</strong> questões</span>
      </section>

      <section className="study-workspace-toolbar">
        <div>
          <button type="button" className={leftRailOpen ? 'active' : ''} onClick={() => setLeftRailOpen((value) => !value)} aria-label="Alternar trilhas"><PanelLeftClose className="h-4 w-4" /> Trilhas</button>
          <button type="button" className={rightRailOpen ? 'active' : ''} onClick={() => setRightRailOpen((value) => !value)} aria-label="Alternar painel tático"><PanelRightClose className="h-4 w-4" /> Painel tático</button>
        </div>
        <button type="button" className={focusMode ? 'active' : ''} onClick={toggleFocus}><Focus className="h-4 w-4" /> {focusMode ? 'Sair do modo foco' : 'Modo foco'}</button>
      </section>

      <div className={`study-workspace${leftRailOpen ? '' : ' modules-collapsed'}${rightRailOpen ? '' : ' tactical-collapsed'}`}>
        {leftRailOpen && (
          <aside className="study-module-rail">
            <div className="study-rail-heading">
              <div><span>Trilhas do edital</span><strong>7 disciplinas</strong></div>
              <span>{totalCoverage}%</span>
            </div>
            <label className="study-search">
              <Search className="h-4 w-4" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar assunto ou lei" />
              {query && <button type="button" onClick={() => setQuery('')} aria-label="Limpar busca">×</button>}
            </label>

            {query ? (
              <div className="study-search-results">
                <span>{searchResults.length} resultado{searchResults.length === 1 ? '' : 's'}</span>
                {searchResults.slice(0, 30).map(({ module, topic: resultTopic }) => (
                  <button type="button" key={`${module.id}:${resultTopic.id}`} onClick={() => { selectTopic(module, resultTopic, 'AULA'); setQuery(''); }}>
                    <small>{module.shortName}</small><strong>{resultTopic.title}</strong><ChevronRight className="h-4 w-4" />
                  </button>
                ))}
                {searchResults.length === 0 && <p>Nenhum conteúdo corresponde à busca.</p>}
              </div>
            ) : (
              <div className="study-module-list">
                {moduleMetrics.map((module) => (
                  <button type="button" key={module.id} onClick={() => selectModule(module)} className={module.id === activeModule.id ? 'active' : ''}>
                    <span className={`study-priority priority-${normalize(module.priority)}`}>{module.priority}</span>
                    <strong>{module.shortName}</strong>
                    <small>{module.block === 'MÉTODO' ? 'estratégia' : `${module.cycleShare}% do ciclo`} · revisão digital</small>
                    <i style={{ width: `${Math.max(module.mastery, 2)}%` }} />
                    <ChevronRight className="h-4 w-4" />
                  </button>
                ))}
              </div>
            )}
          </aside>
        )}

        <section className="study-reader" aria-label="Leitor da Central de Estudos">
          <section className="study-reader-header">
            <div>
              <div className="study-reader-labels">
                <span>{activeModule.block}</span><span>{activeModule.priority}</span><span>{activeModule.cycleShare}% do ciclo</span>
              </div>
              <h2>{activeModule.name}</h2>
              <p>{activeModule.summary}</p>
            </div>
            <div className="study-reader-score">
              <strong>{activeMetric.attempted ? `${activeMetric.accuracy}%` : '—'}</strong>
              <span>{activeMetric.attempted ? `${activeMetric.attempted} respostas` : 'linha de base pendente'}</span>
            </div>
          </section>

          <nav className="study-reader-tabs" aria-label="Modos de estudo">
            <button type="button" className={readerTab === 'RESUMO' ? 'active' : ''} onClick={() => setReaderTab('RESUMO')}><BookMarked className="h-4 w-4" /> Resumo</button>
            <button type="button" className={readerTab === 'AULA' ? 'active' : ''} onClick={() => setReaderTab('AULA')}><GraduationCap className="h-4 w-4" /> Aula</button>
            <button type="button" className={readerTab === 'LEI' ? 'active' : ''} onClick={() => setReaderTab('LEI')}><Gavel className="h-4 w-4" /> Lei seca</button>
            <button type="button" className={readerTab === 'QUESTOES' ? 'active' : ''} onClick={() => setReaderTab('QUESTOES')}><FileQuestion className="h-4 w-4" /> Questões</button>
            <button type="button" className={readerTab === 'MAPA' ? 'active' : ''} onClick={() => setReaderTab('MAPA')}><ListChecks className="h-4 w-4" /> Mapa</button>
            <button type="button" className={readerTab === 'FONTES' ? 'active' : ''} onClick={() => setReaderTab('FONTES')}><Library className="h-4 w-4" /> Fontes</button>
          </nav>

          {!['MAPA', 'FONTES'].includes(readerTab) && (
            <div className="study-reading-layout">
              <nav className="study-topic-index" aria-label="Unidades desta trilha">
                <span>{activeModule.topics.length} unidades</span>
                {activeModule.topics.map((item, index) => {
                  const status = mastery[`${activeModule.id}:${item.id}`] ?? 'NOVO';
                  return (
                    <button type="button" key={item.id} className={item.id === activeTopic.id ? 'active' : ''} onClick={() => selectTopic(activeModule, item)}>
                      <span>{String(index + 1).padStart(2, '0')}</span>
                      <strong>{item.title}</strong>
                      <i className={`mastery-${normalize(status)}`} title={masteryLabel[status]} />
                    </button>
                  );
                })}
              </nav>

              <article className="study-topic-sheet">
                <section className="study-topic-heading">
                  <div className="study-topic-meta"><span>{activeTopic.incidence}</span><span><Clock3 className="h-3.5 w-3.5" /> {activeTopic.estimatedMinutes} min</span><span>{activeTopic.lessonBlocks.length} microtemas</span></div>
                  <h3>{activeTopic.title}</h3>
                  <p>{activeTopic.objective}</p>
                  <div className="study-mastery-control" aria-label="Domínio do tópico">
                    {(['NOVO', 'REVISAR', 'DOMINADO'] as Mastery[]).map((status) => (
                      <button type="button" key={status} className={activeMastery === status ? 'active' : ''} onClick={() => setTopicMastery(status)}>
                        {status === 'DOMINADO' ? <CheckCircle2 className="h-4 w-4" /> : status === 'REVISAR' ? <RotateCcw className="h-4 w-4" /> : <CircleDot className="h-4 w-4" />}
                        {masteryLabel[status]}
                      </button>
                    ))}
                  </div>
                </section>

                {readerTab === 'RESUMO' && (
                  <div className="study-tab-page">
                    <section className="study-essential-block">
                      <h4><CheckCircle2 className="h-5 w-5" /> Essencial para acertar</h4>
                      <div>{activeTopic.essentials.map((item) => <p key={item}><Check className="h-4 w-4" />{item}</p>)}</div>
                    </section>
                    <div className="study-two-column">
                      <section><h4><Scale className="h-5 w-5" /> Não confunda</h4><ul>{activeTopic.distinctions.map((item) => <li key={item}>{item}</li>)}</ul></section>
                      <section><h4><FileQuestion className="h-5 w-5" /> Como vira questão</h4><ul>{activeTopic.questionPatterns.map((item) => <li key={item}>{item}</li>)}</ul></section>
                    </div>
                    <section className="study-anchor-block">
                      <div><span>Base de revisão</span>{activeTopic.anchors.map((anchor) => <strong key={anchor}>{anchor}</strong>)}</div>
                      <button type="button" onClick={() => practice(10)}>Treinar 10 questões <ArrowRight className="h-4 w-4" /></button>
                    </section>
                  </div>
                )}

                {readerTab === 'AULA' && (
                  <div className="study-tab-page study-lesson-page">
                    <div className="study-lesson-intro"><Brain className="h-5 w-5" /><p>Leia para decidir: cada bloco termina em critérios que mudam alternativa, fluxo ou conduta.</p></div>
                    <div className="study-lesson-blocks">
                      {activeTopic.lessonBlocks.map((block, index) => (
                        <section key={block.title}>
                          <span>{String(index + 1).padStart(2, '0')}</span><div><h4>{block.title}</h4><p>{block.explanation}</p><ul>{block.points.map((point) => <li key={point}>{point}</li>)}</ul></div>
                        </section>
                      ))}
                    </div>
                    <section className="study-case-card">
                      <div><span>Caso resolvido</span><h4>Da situação à decisão correta</h4></div>
                      <p className="case-scenario">{activeTopic.caseStudy.scenario}</p>
                      <div className="case-decision"><CheckCircle2 className="h-5 w-5" /><p><strong>Decisão</strong>{activeTopic.caseStudy.decision}</p></div>
                      <ol>{activeTopic.caseStudy.reasoning.map((reason) => <li key={reason}>{reason}</li>)}</ol>
                    </section>
                    <section className="study-flashcards">
                      <div><span>Revisão ativa</span><h4>Flashcards do tópico</h4><small>Clique antes de olhar a resposta.</small></div>
                      <div>{activeTopic.flashcards.map((card, index) => {
                        const revealed = revealedFlashcards.has(index);
                        return (
                          <button type="button" key={card.front} className={revealed ? 'revealed' : ''} onClick={() => setRevealedFlashcards((current) => {
                            const next = new Set(current);
                            if (next.has(index)) next.delete(index); else next.add(index);
                            return next;
                          })}>
                            <span>{revealed ? 'Resposta' : 'Pergunta'}</span><strong>{revealed ? card.back : card.front}</strong><small>{revealed ? 'Clique para ocultar' : 'Revelar resposta'}</small>
                          </button>
                        );
                      })}</div>
                    </section>
                    <section className="study-notes">
                      <div><NotebookPen className="h-5 w-5" /><span><strong>Meu registro de revisão</strong><small>Sincronizado automaticamente com sua conta.</small></span></div>
                      <textarea value={notes[activeTopicKey] ?? ''} onChange={(event) => ctx.setStudyNotes((current) => ({ ...current, [activeTopicKey]: event.target.value }))} placeholder="Registre a regra que muda sua resposta, não copie a aula inteira." />
                    </section>
                  </div>
                )}

                {readerTab === 'LEI' && (
                  <div className="study-tab-page study-law-page">
                    <section className="study-cutoff-banner">
                      <AlertTriangle className="h-5 w-5" /><div><span>Corte legislativo confirmado</span><strong>{INSS_LEGISLATIVE_CUTOFF.date}</strong><p>{INSS_LEGISLATIVE_CUTOFF.rule} {INSS_LEGISLATIVE_CUTOFF.excluded}</p><small>Edital, itens {INSS_LEGISLATIVE_CUTOFF.editalItem}</small></div>
                    </section>
                    <div className="study-law-list">
                      {activeTopic.legalNotes.map((note) => (
                        <section key={`${note.label}:${note.rule}`}>
                          <div><span className={`law-status status-${normalize(note.status)}`}>{note.status}</span>{note.url && <a href={note.url} target="_blank" rel="noreferrer">Fonte oficial <ExternalLink className="h-3.5 w-3.5" /></a>}</div>
                          <h4>{note.label}</h4><p>{note.rule}</p><small><AlertTriangle className="h-4 w-4" /> Pegadinha: {note.trap}</small>
                        </section>
                      ))}
                    </div>
                    <section className="study-checklist"><h4><ListChecks className="h-5 w-5" /> Checklist de domínio</h4>{activeTopic.checklist.map((item) => <p key={item}><Check className="h-4 w-4" />{item}</p>)}</section>
                  </div>
                )}

                {readerTab === 'QUESTOES' && (
                  <div className="study-tab-page study-question-diagnostic">
                    <div className="study-diagnostic-grid">
                      <section><span>Questões relacionadas</span><strong>{activeTopicQuestions.length}</strong><small>{activeModuleQuestions.length} no bloco inteiro</small></section>
                      <section><span>No caderno de erros</span><strong>{activeErrorCount}</strong><small>itens deste microtema</small></section>
                      <section><span>Dificuldade</span><strong>{activeDifficulty['DIFÍCIL']}</strong><small>difíceis · {activeDifficulty['MÉDIO']} médias · {activeDifficulty['FÁCIL']} fáceis</small></section>
                    </div>
                    <section className="study-question-patterns"><h4><FileQuestion className="h-5 w-5" /> O que detectar nos itens</h4>{activeTopic.questionPatterns.map((pattern, index) => <div key={pattern}><span>{String(index + 1).padStart(2, '0')}</span><p>{pattern}</p></div>)}</section>
                    <section className="study-practice-actions">
                      <div><span>Treino dirigido</span><p>{'Um núcleo, uma versão por banca. O treino usa a banca selecionada na tela inicial.'}</p></div>
                      <div><button type="button" onClick={() => practice(1)}>Questão do tópico <ArrowRight className="h-4 w-4" /></button><button type="button" onClick={() => practice(20, false)}>20 questões da disciplina <ArrowRight className="h-4 w-4" /></button></div>
                    </section>
                    <p className="study-authorial-note"><BookMarked className="h-4 w-4" /> Banco autoral com 390 núcleos e 1.170 versões. Dificuldade estimada editorialmente, sem calibração estatística.</p>
                  </div>
                )}
              </article>
            </div>
          )}

          {readerTab === 'MAPA' && (
            <div className="study-map-page">
              <section className="study-map-summary"><span>Cobertura desta trilha</span><strong>{activeModule.topics.length} unidades · {activeModule.topics.reduce((sum, item) => sum + item.lessonBlocks.length, 0)} microtemas · {activeMetric.mastery}% dominado</strong><p>Resumos autorais com exemplos, fundamentos e questões vinculadas.</p></section>
              <section className="study-syllabus-list"><h3>Tópicos de revisão do programa</h3>{activeModule.syllabusItems.map((item) => <p key={item}><Check className="h-4 w-4" />{item}</p>)}</section>
              <div className="study-topic-map">
                {activeModule.topics.map((item, index) => {
                  const status = mastery[`${activeModule.id}:${item.id}`] ?? 'NOVO';
                  return <button type="button" key={item.id} onClick={() => selectTopic(activeModule, item, 'AULA')}><span>{String(index + 1).padStart(2, '0')}</span><div><small>Revisão · {item.estimatedMinutes} min · {item.lessonBlocks.length} microtemas</small><strong>{item.title}</strong><p>{item.objective}</p></div><i className={`mastery-${normalize(status)}`}>{masteryLabel[status]}</i><ChevronRight className="h-5 w-5" /></button>;
                })}
              </div>
            </div>
          )}

          {readerTab === 'FONTES' && (
            <div className="study-source-page">
              <section className="study-map-summary"><span>Rastreabilidade editorial</span><strong>Fontes e fundamentos por tópico</strong><p>Consulte os fundamentos deste tópico. O relatório detalha a seleção de fontes, provas e hipóteses de banca.</p></section>
              <div className="study-material-catalog">
                {INSS_SOURCES.filter(entry=>sourceIds.has(entry.id)).map((entry,index)=><section key={entry.id} className="active-source"><div><span>{String(index+1).padStart(2,'0')}</span><small>{entry.kind}</small></div><h3>{entry.title}</h3><p>Referência do tópico · consulta indicada em {entry.checkedAt}</p><a className="text-blue-700 underline" href={entry.url} target="_blank" rel="noreferrer">Abrir fonte ↗</a></section>)}
              </div>
            </div>
          )}
        </section>

        {rightRailOpen && (
          <aside className="study-tactical-panel">
            <section className="study-tactical-primary">
              <span>Próxima ação</span><h3>{lowestPerformanceModule ? lowestPerformanceModule.shortName : activeTopic.title}</h3>
              <p>{lowestPerformanceModule ? `${lowestPerformanceModule.accuracy}% de acerto: menor desempenho já medido.` : 'Complete uma sessão dirigida e gere sua linha de base.'}</p>
              <button type="button" onClick={() => practice(10)}>Treinar este tópico <ArrowRight className="h-4 w-4" /></button>
            </section>
            <section className="study-session-plan">
              <div><Clock3 className="h-5 w-5" /><span>Sessão de {activeTopic.estimatedMinutes} min</span></div>
              <ol><li><strong>{sessionTheory} min</strong><span>Aula e decisão do caso.</span></li><li><strong>{sessionPractice} min</strong><span>Questões sem consulta.</span></li><li><strong>{sessionReview} min</strong><span>Erro e flashcards.</span></li></ol>
            </section>
            <section className="study-topic-status"><span>Unidade atual</span><strong>{activeTopic.incidence}</strong><p>{masteryLabel[activeMastery]}</p><div><i style={{ width: `${activeMetric.mastery}%` }} /></div><small>{activeMetric.mastery}% da trilha dominada</small></section>
            <section className="study-cutoffs"><span>Pontos de corte</span><div><strong>10/20</strong><small>mínimo em gerais</small></div><div><strong>40/80</strong><small>mínimo em específicas</small></div><p><AlertTriangle className="h-4 w-4" /> Um bom total não compensa reprovação em um bloco.</p></section>
            <div className="study-progress-mini"><span>Seu desempenho geral</span><strong>{overallAccuracy}%</strong><div><i style={{ width: `${Math.max(overallAccuracy, 2)}%` }} /></div><small>{ctx.stats.totalAttempted} respostas · {ctx.questionBankOverview.dueToday} revisões hoje</small></div>
            <div className="study-bank-mini"><BarChart3 className="h-4 w-4" /><span><strong>{activeMetric.bank}</strong> questões na trilha</span></div>
          </aside>
        )}
      </div>
    </motion.div>
  );
}
