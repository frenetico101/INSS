import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  Brain,
  CheckCircle,
  CheckCircle2,
  Edit3,
  Flame,
  Info,
  Layers3,
  NotebookPen,
  Radar,
  Search,
  ShieldCheck,
  Target,
  Trash2,
  Trophy,
  Zap,
} from 'lucide-react';

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

const inferPattern = (question:any,meta:any) => meta?.tema || question?.category || 'Revisão de fundamento';

const buildAutoNote = (question: any, meta: any, answerLabel: string) => {
  const pattern = inferPattern(question, meta);
  const pitfall = meta?.pitfall ?? pattern;
  return `Padrão do erro: ${pattern}.\nRegra curta: ${pitfall}.\nGabarito correto: ${answerLabel}.\nDesarme banca: antes de marcar, comparar o conceito com o rival mais próximo e circular restritivas, prazos, idades, órgão competente e exceções.\nRevisão ativa: explicar em voz alta por que o item está ${answerLabel}.`;
};

const masteryLabel = (entry: any, due: boolean) => {
  if (entry.mastered) return { label: 'Dominada', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  if (due) return { label: 'Vencida hoje', className: 'bg-rose-50 text-rose-700 border-rose-200' };
  return { label: 'Em incubação', className: 'bg-amber-50 text-amber-700 border-amber-200' };
};

export default function ErrorsView({ ctx }: { ctx: any }) {
  const {
    setErrorNotebook,
    errorNotebook,
    setView,
    QUESTIONS,
    difficultyStyles,
    getQuestionMeta,
    formatAnswerLabel,
    updateErrorNote,
    getReviewQueue,
    startReviewFromEntries,
    performanceAnalytics,
    setQuizQuestions,
    setCurrentQuestionIndex,
    setScore,
    setAnswers,
    setShowExplanation,
    setCurrentReviewEntryId,
    setSearchQuery,
  } = ctx;

  const [filter, setFilter] = useState<'ALL' | 'DUE' | 'MASTERED' | 'OPEN'>('ALL');
  const [patternFilter, setPatternFilter] = useState('ALL');
  const [themeFilter, setThemeFilter] = useState('ALL');

  const dueItems = useMemo(() => getReviewQueue(errorNotebook), [errorNotebook, getReviewQueue]);
  const revisionaryThemes = new Set((performanceAnalytics.revisionaryRows ?? []).map((row: any) => row.label));

  const enrichedNotebook = useMemo(() => {
    return errorNotebook
      .map((entry: any) => {
        const question = QUESTIONS.find((item: any) => item.id === entry.id);
        if (!question) return null;
        const meta = getQuestionMeta(question);
        const isDue = dueItems.some((due: any) => due.id === entry.id);
        const pattern = inferPattern(question, meta);
        return { entry, question, meta, isDue, pattern };
      })
      .filter(Boolean) as any[];
  }, [errorNotebook, QUESTIONS, getQuestionMeta, dueItems]);

  const patternRows = useMemo(() => {
    const map = new Map<string, { label: string; total: number; due: number; open: number; mastered: number }>();
    enrichedNotebook.forEach((item) => {
      const row = map.get(item.pattern) ?? { label: item.pattern, total: 0, due: 0, open: 0, mastered: 0 };
      row.total += 1;
      if (item.isDue) row.due += 1;
      if (item.entry.mastered) row.mastered += 1;
      else row.open += 1;
      map.set(item.pattern, row);
    });
    return Array.from(map.values()).sort((a, b) => b.open - a.open || b.due - a.due || b.total - a.total).slice(0, 8);
  }, [enrichedNotebook]);

  const themeRows = useMemo(() => {
    const map = new Map<string, { label: string; total: number; due: number }>();
    enrichedNotebook.forEach((item) => {
      const label = item.meta.tema ?? item.question.category ?? 'Sem tema';
      const row = map.get(label) ?? { label, total: 0, due: 0 };
      row.total += 1;
      if (item.isDue) row.due += 1;
      map.set(label, row);
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total).slice(0, 10);
  }, [enrichedNotebook]);

  const filteredNotebook = enrichedNotebook.filter((item) => {
    if (filter === 'DUE' && !item.isDue) return false;
    if (filter === 'MASTERED' && !item.entry.mastered) return false;
    if (filter === 'OPEN' && item.entry.mastered) return false;
    if (patternFilter !== 'ALL' && item.pattern !== patternFilter) return false;
    if (themeFilter !== 'ALL' && (item.meta.tema ?? item.question.category) !== themeFilter) return false;
    return true;
  });

  const launchRevisionary = () => {
    const revisionaryQuestions = QUESTIONS.filter((question: any) => revisionaryThemes.has(getQuestionMeta(question).tema));
    if (revisionaryQuestions.length === 0) return;
    setQuizQuestions(revisionaryQuestions);
    setCurrentQuestionIndex(0);
    setScore(0);
    setAnswers([]);
    setShowExplanation(false);
    setCurrentReviewEntryId(revisionaryQuestions[0]?.id ?? null);
    setView('SRS_REVIEW');
  };

  const launchPatternReview = (pattern: string) => {
    const entries = enrichedNotebook.filter((item) => item.pattern === pattern).map((item) => item.entry);
    startReviewFromEntries(entries, 'Nenhuma questão encontrada para este padrão de erro.');
  };

  const openPatternSearch = (pattern: string) => {
    if (typeof setSearchQuery === 'function') setSearchQuery(pattern);
    setView('SEARCH');
  };

  const totalOpen = errorNotebook.filter((entry: any) => !entry.mastered).length;
  const mastered = errorNotebook.filter((entry: any) => entry.mastered).length;
  const masteryRate = errorNotebook.length ? Math.round((mastered / errorNotebook.length) * 100) : 100;
  const highRiskPatterns = patternRows.filter((row) => row.open >= 2 || row.due >= 1).length;

  return (
    <motion.div
      key="errors"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-8 pb-12"
    >
      <section className="relative overflow-hidden rounded-[2.2rem] border border-rose-100 bg-gradient-to-br from-slate-950 via-rose-950 to-blue-700 px-6 py-7 text-white shadow-2xl shadow-slate-900/20 md:px-8 md:py-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_16%_18%,rgba(244,63,94,0.28),transparent_38%),radial-gradient(circle_at_88%_0%,rgba(37,99,235,0.32),transparent_36%),radial-gradient(circle_at_12%_100%,rgba(251,191,36,0.16),transparent_40%)]" />
        <div className="relative z-10 grid gap-6 xl:grid-cols-[1.2fr_0.8fr] xl:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.2em] text-rose-100 backdrop-blur">
              <NotebookPen className="h-4 w-4" /> Laboratório de erros
            </div>
            <h2 className="mt-3 max-w-4xl text-4xl font-black tracking-tight md:text-4xl">Caderno de Erros Anti-banca</h2>
            <p className="mt-3 max-w-4xl text-sm leading-7 text-rose-50 md:text-base">
              Agora o erro vira padrão, o padrão vira revisão e a revisão vira ponto. Use esta tela para descobrir exatamente como a banca está te derrubando: conceito rival, palavra restritiva, órgão trocado, prazo, idade ou exceção.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button onClick={() => startReviewFromEntries(dueItems, 'Nada vencido hoje no SRS.')} className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-black text-rose-700 shadow-xl shadow-slate-950/20 transition hover:scale-[1.02]">
                <Zap className="h-4 w-4" /> Anki/Diária ({dueItems.length})
              </button>
              <button onClick={() => startReviewFromEntries(errorNotebook, 'Seu caderno de erros está vazio.')} className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-black text-white backdrop-blur transition hover:bg-white/15">
                <Layers3 className="h-4 w-4" /> Revisão Tudão
              </button>
              <button onClick={launchRevisionary} className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-black text-white backdrop-blur transition hover:bg-white/15">
                <Radar className="h-4 w-4" /> Revisionário
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-3xl border border-white/15 bg-white/10 p-4 backdrop-blur">
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-rose-100">Total</p>
              <p className="mt-2 text-4xl font-black">{errorNotebook.length}</p>
            </div>
            <div className="rounded-3xl border border-white/15 bg-white/10 p-4 backdrop-blur">
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-rose-100">Vencidas</p>
              <p className="mt-2 text-4xl font-black">{dueItems.length}</p>
            </div>
            <div className="rounded-3xl border border-white/15 bg-white/10 p-4 backdrop-blur">
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-rose-100">Em aberto</p>
              <p className="mt-2 text-4xl font-black">{totalOpen}</p>
            </div>
            <div className="rounded-3xl border border-white/15 bg-white/10 p-4 backdrop-blur">
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-rose-100">Domínio</p>
              <p className="mt-2 text-4xl font-black">{masteryRate}%</p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-7 xl:grid-cols-[1.08fr_0.92fr]">
        <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm md:p-7">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.22em] text-rose-600"><Flame className="h-4 w-4" />Padrões de queda</p>
              <h3 className="mt-2 text-2xl font-black text-slate-950">Onde a banca está te vencendo</h3>
              <p className="mt-1 text-sm text-slate-500">Clique em um padrão para filtrar ou iniciar revisão cirúrgica.</p>
            </div>
            <span className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-black text-rose-700">{highRiskPatterns} foco(s) críticos</span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
            {patternRows.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm font-bold text-slate-500 md:col-span-2">Nenhum padrão registrado ainda.</div>
            ) : patternRows.map((row) => (
              <div key={row.label} className="rounded-3xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-black leading-snug text-slate-950">{row.label}</h4>
                  <span className="rounded-full bg-slate-950 px-3 py-1 text-[10px] font-black text-white">{row.total}</span>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  <div className="rounded-2xl bg-rose-50 p-3 text-center"><p className="text-[9px] font-black uppercase text-rose-500">Due</p><p className="text-xl font-black text-slate-950">{row.due}</p></div>
                  <div className="rounded-2xl bg-amber-50 p-3 text-center"><p className="text-[9px] font-black uppercase text-amber-500">Abertas</p><p className="text-xl font-black text-slate-950">{row.open}</p></div>
                  <div className="rounded-2xl bg-emerald-50 p-3 text-center"><p className="text-[9px] font-black uppercase text-emerald-500">Dom.</p><p className="text-xl font-black text-slate-950">{row.mastered}</p></div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button onClick={() => setPatternFilter(row.label)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-black text-slate-700 hover:bg-slate-50">Filtrar</button>
                  <button onClick={() => launchPatternReview(row.label)} className="rounded-xl bg-slate-950 px-3 py-2 text-xs font-black text-white hover:bg-blue-700">Revisar</button>
                  <button onClick={() => openPatternSearch(row.label)} className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-black text-blue-700 hover:bg-blue-100">Buscar teoria</button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm md:p-7">
          <p className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.22em] text-blue-600"><Trophy className="h-4 w-4" />Temas mais perigosos</p>
          <h3 className="mt-2 text-2xl font-black text-slate-950">Prioridade de recuperação</h3>
          <div className="mt-5 space-y-3">
            {themeRows.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm font-bold text-slate-500">Sem temas no caderno.</div>
            ) : themeRows.map((row) => (
              <button key={row.label} onClick={() => setThemeFilter(row.label)} className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left transition hover:border-blue-200 hover:bg-blue-50">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-black text-slate-900">{row.label}</span>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-black text-slate-700">{row.total}</span>
                </div>
                <div className="mt-3 h-2 rounded-full bg-white">
                  <div className="h-2 rounded-full bg-blue-600" style={{ width: `${Math.min(100, row.total * 18)}%` }} />
                </div>
                <p className="mt-2 text-xs font-bold text-slate-500">{row.due} vencida(s) hoje</p>
              </button>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.22em] text-slate-400"><Target className="h-4 w-4" />Fila de correção</p>
            <h3 className="mt-2 text-2xl font-black text-slate-950">Questões que ainda precisam virar ponto</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'ALL', label: 'Todas' },
              { id: 'DUE', label: 'Só vencidas' },
              { id: 'OPEN', label: 'Em aberto' },
              { id: 'MASTERED', label: 'Dominadas' },
            ].map((option) => (
              <button
                key={option.id}
                onClick={() => setFilter(option.id as any)}
                className={`rounded-2xl px-4 py-2 text-xs font-black ${filter === option.id ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}
              >
                {option.label}
              </button>
            ))}
            {(patternFilter !== 'ALL' || themeFilter !== 'ALL') && (
              <button onClick={() => { setPatternFilter('ALL'); setThemeFilter('ALL'); }} className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-black text-rose-700 hover:bg-rose-100">
                Limpar filtros
              </button>
            )}
            <button onClick={() => setErrorNotebook([])} className="rounded-2xl border border-rose-200 px-4 py-2 text-xs font-black text-rose-600 transition hover:bg-rose-50">
              Limpar Tudo
            </button>
          </div>
        </div>
      </section>

      {errorNotebook.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-4">
          <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h3 className="text-xl font-bold text-slate-900">Seu caderno está vazio!</h3>
          <p className="text-slate-500">Parabéns! Você ainda não errou nenhuma questão ou já revisou todas.</p>
          <button onClick={() => setView('HOME')} className="bg-blue-600 text-white px-6 py-2 rounded-xl font-bold">Começar Simulado</button>
        </div>
      ) : filteredNotebook.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-12 text-center">
          <AlertTriangle className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-4 text-xl font-black text-slate-900">Nenhum erro neste filtro.</h3>
          <p className="mt-2 text-sm text-slate-500">Limpe os filtros ou escolha outro padrão/tema para revisar.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredNotebook.map(({ entry, question: q, meta, isDue, pattern }) => {
            const status = masteryLabel(entry, isDue);
            const answerLabel = formatAnswerLabel(q, q.answer);
            return (
              <div key={entry.id} className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
                <div className="p-6 space-y-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-slate-600">
                        {q.source} | {q.category}
                      </span>
                      <span className={`rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-widest ${difficultyStyles[meta.difficulty]}`}>
                        {meta.difficulty}
                      </span>
                      {meta.artigo && <span className="rounded-full bg-blue-50 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-blue-700">{meta.artigo}</span>}
                      <span className={`rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-widest ${status.className}`}>{status.label}</span>
                      {revisionaryThemes.has(meta.tema) && <span className="rounded-full bg-violet-50 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-violet-700">Revisionário</span>}
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => setErrorNotebook((prev: any[]) => prev.map((item: any) => item.id === entry.id ? { ...item, mastered: !item.mastered } : item))} className={`p-2 rounded-xl transition-colors ${entry.mastered ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400 hover:text-emerald-600'}`}>
                        <CheckCircle className="w-5 h-5" />
                      </button>
                      <button onClick={() => setErrorNotebook((prev: any[]) => prev.filter((item: any) => item.id !== entry.id))} className="rounded-xl bg-slate-100 p-2 text-slate-400 transition hover:text-rose-500">
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  <div className="rounded-3xl border border-slate-100 bg-slate-50 p-5">
                    <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Enunciado que te derrubou</p>
                    <p className="mt-3 text-base font-bold leading-7 text-slate-900">{q.text}</p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                    <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
                      <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-emerald-600"><Info className="w-4 h-4" />Gabarito</div>
                      <p className="mt-2 text-2xl font-black text-slate-950">{answerLabel}</p>
                    </div>
                    <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4">
                      <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-amber-600"><Flame className="w-4 h-4" />Padrão</div>
                      <p className="mt-2 text-sm font-black leading-5 text-slate-950">{pattern}</p>
                    </div>
                    <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
                      <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-blue-600"><ShieldCheck className="w-4 h-4" />Tema</div>
                      <p className="mt-2 text-sm font-black leading-5 text-slate-950">{meta.tema}</p>
                    </div>
                  </div>

                  {q.explanation && (
                    <div className="rounded-3xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Comentário técnico</p>
                      <p className="mt-3 text-sm leading-7 text-slate-600">{q.explanation}</p>
                    </div>
                  )}

                  {meta.pitfall && (
                    <div className="rounded-3xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
                      <strong>Pegadinha monitorada:</strong> {meta.pitfall}
                    </div>
                  )}

                  <div className="rounded-3xl border border-blue-100 bg-blue-50 p-5">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.2em] text-blue-600">
                        <Brain className="w-4 h-4" />
                        Regra de blindagem para não errar de novo
                      </div>
                      <button onClick={() => updateErrorNote(entry.id, buildAutoNote(q, meta, answerLabel))} className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-black text-blue-700 hover:bg-blue-100">
                        Preencher nota inteligente
                      </button>
                    </div>
                    <textarea
                      value={entry.notes ?? ''}
                      onChange={(event) => updateErrorNote(entry.id, event.target.value)}
                      placeholder="Escreva: qual conceito confundi, qual palavra me enganou, qual regra curta devo repetir e qual par rival preciso comparar."
                      className="mt-4 w-full min-h-[125px] resize-y rounded-2xl border border-slate-200 bg-white p-4 text-sm leading-6 text-slate-700 outline-none focus:ring-4 focus:ring-blue-100"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 bg-slate-50 p-4 text-xs font-bold text-slate-500">
                  <span className="inline-flex items-center gap-2"><Edit3 className="w-3 h-3" />Erro bom é erro classificado.</span>
                  <span className="inline-flex items-center gap-2"><Target className="w-3 h-3" />Revisão diária primeiro, teoria depois.</span>
                  <button onClick={() => openPatternSearch(pattern)} className="ml-auto inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-700 hover:bg-blue-50 hover:text-blue-700"><Search className="h-3 w-3" />Buscar padrão</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
