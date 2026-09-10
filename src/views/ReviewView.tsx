import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  Clock,
  Eye,
  Flame,
  Lightbulb,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  Volume2,
  XCircle,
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

const gradeInfo: Record<number, { label: string; hint: string; className: string }> = {
  1: { label: 'Esqueci total', hint: 'Volta rápido para a fila.', className: 'hover:bg-rose-600 hover:text-white border-rose-100 bg-rose-50 text-rose-700' },
  2: { label: 'Difícil', hint: 'Sabia pouco ou chutei.', className: 'hover:bg-orange-600 hover:text-white border-orange-100 bg-orange-50 text-orange-700' },
  3: { label: 'Médio', hint: 'Acertei com esforço.', className: 'hover:bg-amber-600 hover:text-white border-amber-100 bg-amber-50 text-amber-700' },
  4: { label: 'Bom', hint: 'Lembrei com segurança.', className: 'hover:bg-blue-600 hover:text-white border-blue-100 bg-blue-50 text-blue-700' },
  5: { label: 'Fácil', hint: 'Dominei sem hesitar.', className: 'hover:bg-emerald-600 hover:text-white border-emerald-100 bg-emerald-50 text-emerald-700' },
};

export default function ReviewView({ ctx }: { ctx: any }) {
  const {
    currentQuestionIndex,
    quizQuestions,
    getQuestionMeta,
    answers,
    handleAnswer,
    formatAnswerLabel,
    difficultyStyles,
    showExplanation,
    handleSRSReview,
    setView,
    speak,
  } = ctx;

  const [blindMode, setBlindMode] = useState(true);
  const [mirrorNote, setMirrorNote] = useState('');
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const question = quizQuestions?.[currentQuestionIndex];
  const meta = question ? getQuestionMeta(question) : null;
  const answerState = answers?.[currentQuestionIndex];
  const progress = quizQuestions?.length ? Math.round(((currentQuestionIndex + (showExplanation ? 1 : 0)) / quizQuestions.length) * 100) : 0;

  const pattern = useMemo(() => question ? inferPattern(question, meta) : '', [question, meta]);
  const speechText = question ? `${question.text}. Gabarito: ${formatAnswerLabel(question, question.answer)}. ${question.explanation ?? ''} ${meta?.comentario?.pegadinha ?? ''}` : '';

  const checklist = [
    'Identifiquei a palavra ou conceito que podia contaminar o item.',
    'Comparei com o conceito rival mais provável da banca.',
    'Consigo explicar o gabarito sem olhar o comentário.',
  ];

  if (!question) {
    return (
      <motion.div
        key="srs-empty"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="mx-auto max-w-3xl py-20 text-center"
      >
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="h-10 w-10" />
        </div>
        <h2 className="mt-6 text-3xl font-black text-slate-900">Nada para revisar agora!</h2>
        <p className="mt-3 text-slate-500">Você está em dia com o SRS. Continue praticando para alimentar a fila com erros realmente úteis.</p>
        <button
          onClick={() => setView('HOME')}
          className="mt-8 rounded-2xl bg-blue-600 px-8 py-3 font-bold text-white transition-all hover:bg-blue-700"
        >
          Voltar ao Início
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div
      key="srs"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-5xl space-y-7 pb-12"
    >
      <section className="relative overflow-hidden rounded-[2.2rem] border border-indigo-100 bg-gradient-to-br from-slate-950 via-indigo-950 to-blue-700 px-6 py-7 text-white shadow-2xl shadow-indigo-950/20 md:px-8 md:py-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_18%,rgba(99,102,241,0.35),transparent_38%),radial-gradient(circle_at_88%_0%,rgba(37,99,235,0.35),transparent_36%)]" />
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.2em] text-indigo-100 backdrop-blur">
              <RotateCcw className="h-4 w-4" /> Revisão SRS anti-repetição
            </div>
            <h2 className="mt-3 text-4xl font-black tracking-tight">Revisão ativa banca</h2>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-indigo-100">
              Não é só responder: é identificar a pegadinha, explicar o gabarito e graduar honestamente. A nota 1–5 decide quando essa questão volta para a sua fila.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-3xl border border-white/15 bg-white/10 p-4 backdrop-blur">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-100">Atual</p>
              <p className="mt-1 text-3xl font-black">{currentQuestionIndex + 1}</p>
            </div>
            <div className="rounded-3xl border border-white/15 bg-white/10 p-4 backdrop-blur">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-100">Total</p>
              <p className="mt-1 text-3xl font-black">{quizQuestions.length}</p>
            </div>
            <div className="rounded-3xl border border-white/15 bg-white/10 p-4 backdrop-blur">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-100">Progresso</p>
              <p className="mt-1 text-3xl font-black">{progress}%</p>
            </div>
          </div>
        </div>
        <div className="relative z-10 mt-5 h-2 rounded-full bg-white/15">
          <div className="h-2 rounded-full bg-white transition-all" style={{ width: `${progress}%` }} />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm md:p-8">
          <div className="mb-6 flex flex-wrap gap-2">
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-indigo-700">
              {question.category}
            </span>
            <span className={`rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-widest ${difficultyStyles[meta.difficulty]}`}>
              {meta.difficulty}
            </span>
            <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest ${question.type === 'MULTIPLA_ESCOLHA' ? 'bg-violet-50 text-violet-700' : 'bg-emerald-50 text-emerald-700'}`}>
              {question.type === 'MULTIPLA_ESCOLHA' ? 'Múltipla escolha' : 'Certo/Errado'}
            </span>
            {meta.artigo && (
              <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-slate-700">
                {meta.artigo}
              </span>
            )}
          </div>

          {question.supportText && (
            <div className="mb-6 rounded-3xl border border-amber-300 bg-amber-50 px-6 py-5">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-700">{question.supportTitle ?? 'Texto de apoio'}</p>
              <p className="mt-3 text-base leading-8 text-slate-700">{question.supportText}</p>
            </div>
          )}

          <div className="rounded-3xl border border-slate-100 bg-slate-50 p-6">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Enunciado</p>
            <h3 className={`mt-3 text-xl font-black leading-8 text-slate-950 ${blindMode && !showExplanation ? 'select-none' : ''}`}>
              {question.text}
            </h3>
          </div>

          {!showExplanation && (
            <div className="mt-6 rounded-3xl border border-blue-100 bg-blue-50 p-5">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-blue-600"><Brain className="h-4 w-4" />Resposta mental antes do clique</p>
                  <p className="mt-2 text-sm leading-6 text-slate-600">Escreva em uma frase qual é a pegadinha provável. Isso força recuperação ativa antes de ver o comentário.</p>
                </div>
                <button onClick={() => setBlindMode(!blindMode)} className="inline-flex items-center gap-2 rounded-2xl border border-blue-200 bg-white px-4 py-2 text-xs font-black text-blue-700 hover:bg-blue-100">
                  <Eye className="h-4 w-4" /> {blindMode ? 'Modo foco' : 'Foco off'}
                </button>
              </div>
              <textarea
                value={mirrorNote}
                onChange={(event) => setMirrorNote(event.target.value)}
                placeholder="Ex.: confundi carência com qualidade de segurado; preciso conferir a regra e as exceções."
                className="mt-4 w-full min-h-[90px] rounded-2xl border border-blue-100 bg-white p-4 text-sm leading-6 text-slate-700 outline-none focus:ring-4 focus:ring-blue-100"
              />
            </div>
          )}

          {!showExplanation ? (
            question.type === 'MULTIPLA_ESCOLHA' ? (
              <div className="mt-6 grid grid-cols-1 gap-4">
                {(question.options ?? []).map((option: string, idx: number) => (
                  <button
                    key={idx}
                    onClick={() => handleAnswer(option)}
                    className="rounded-2xl border border-slate-100 bg-white p-5 text-left font-bold text-slate-700 transition-all hover:border-indigo-200 hover:bg-indigo-50"
                  >
                    {option}
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <button
                  onClick={() => handleAnswer(true)}
                  className="rounded-3xl border border-emerald-200 bg-emerald-50 p-6 text-center text-xl font-black text-emerald-700 transition-all hover:bg-emerald-100"
                >
                  CERTO
                </button>
                <button
                  onClick={() => handleAnswer(false)}
                  className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-center text-xl font-black text-rose-700 transition-all hover:bg-rose-100"
                >
                  ERRADO
                </button>
              </div>
            )
          ) : (
            <div className="mt-6 space-y-6">
              <div className={`rounded-3xl border p-6 ${answerState?.correct ? 'border-emerald-100 bg-emerald-50' : 'border-rose-100 bg-rose-50'}`}>
                <div className="mb-5 flex items-center gap-3">
                  {answerState?.correct ? <CheckCircle2 className="text-emerald-600" /> : <XCircle className="text-rose-600" />}
                  <span className={`font-black ${answerState?.correct ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {answerState?.correct ? 'Você acertou!' : 'Você errou — agora vira ponto.'}
                  </span>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-2xl bg-white/80 p-4">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Sua resposta</p>
                    <p className="mt-1 font-bold text-slate-700">{formatAnswerLabel(question, answerState?.userChoice)}</p>
                  </div>
                  <div className="rounded-2xl bg-white/80 p-4">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Gabarito</p>
                    <p className="mt-1 font-bold text-slate-700">{formatAnswerLabel(question, question.answer)}</p>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-7 text-slate-700">{question.explanation}</p>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-3xl bg-blue-50 p-5 text-sm text-slate-700">
                  <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-blue-500">Comentário simples</p>
                  {meta.comentario.simples}
                </div>
                <div className="rounded-3xl bg-amber-50 p-5 text-sm text-slate-700">
                  <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-amber-500">Pegadinha</p>
                  {meta.comentario.pegadinha}
                </div>
              </div>
            </div>
          )}
        </div>

        <aside className="space-y-6">
          <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
            <p className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-amber-600"><Flame className="h-4 w-4" />Alerta da banca</p>
            <h4 className="mt-3 text-xl font-black text-slate-950">{pattern}</h4>
            <p className="mt-3 text-sm leading-6 text-slate-500">Use esse alerta como hipótese de leitura. Compare a afirmação com o fundamento e suas condições.</p>
          </div>

          {showExplanation && (
            <div className="rounded-[2rem] border border-blue-100 bg-blue-50 p-6 shadow-sm">
              <p className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-blue-600"><ShieldCheck className="h-4 w-4" />Validação ativa</p>
              <h4 className="mt-3 text-xl font-black text-slate-950">Antes de graduar, confirme:</h4>
              <div className="mt-4 space-y-3">
                {checklist.map((item) => (
                  <label key={item} className="flex cursor-pointer items-start gap-3 rounded-2xl border border-blue-100 bg-white p-3 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(checked[item])}
                      onChange={() => setChecked((prev) => ({ ...prev, [item]: !prev[item] }))}
                      className="mt-1"
                    />
                    <span>{item}</span>
                  </label>
                ))}
              </div>
              <button
                onClick={() => typeof speak === 'function' && speak(speechText)}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-xs font-black text-blue-700 shadow-sm hover:bg-blue-100"
              >
                <Volume2 className="h-4 w-4" /> Ouvir explicação
              </button>
            </div>
          )}

          {showExplanation && (
            <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-center text-sm font-black uppercase tracking-[0.2em] text-slate-500">Como foi a recuperação?</p>
              <p className="mt-2 text-center text-xs leading-5 text-slate-400">Não avalie se acertou. Avalie o esforço mental. Nota baixa faz a questão voltar antes.</p>
              <div className="mt-5 grid grid-cols-1 gap-2">
                {[1, 2, 3, 4, 5].map((quality) => (
                  <button
                    key={quality}
                    onClick={() => {
                      setChecked({});
                      setMirrorNote('');
                      handleSRSReview(quality);
                    }}
                    className={`rounded-2xl border px-4 py-3 text-left transition-all ${gradeInfo[quality].className}`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-black">{quality} — {gradeInfo[quality].label}</span>
                      <Clock className="h-4 w-4" />
                    </div>
                    <p className="mt-1 text-xs font-bold opacity-80">{gradeInfo[quality].hint}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-[2rem] bg-slate-950 p-6 text-white shadow-2xl shadow-slate-900/20">
            <p className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-indigo-200"><Sparkles className="h-4 w-4" />Regra de ouro</p>
            <h4 className="mt-3 text-xl font-black">SRS não é castigo.</h4>
            <p className="mt-3 text-sm leading-6 text-slate-300">É um radar. Questão que volta muitas vezes está dizendo que existe um padrão de banca que ainda não foi blindado.</p>
            <div className="mt-4 rounded-2xl bg-white/10 p-4 text-sm leading-6 text-slate-200">
              <Lightbulb className="mb-2 h-5 w-5 text-amber-300" />
              Se errar duas vezes o mesmo padrão, volte ao Caderno de Erros e preencha a nota inteligente.
            </div>
          </div>
        </aside>
      </section>
    </motion.div>
  );
}
