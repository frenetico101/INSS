import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Bot,
  Brain,
  CheckCircle2,
  ChevronDown,
  FileText,
  GraduationCap,
  HelpCircle,
  Layers3,
  LoaderCircle,
  MessageCircle,
  Send,
  Sparkles,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import {
  AIAssistantAnswer,
  AIAssistantContext,
  AIAssistantMode,
  AIConversationTurn,
  askInssAssistant,
} from '../lib/aiAssistant';

interface AIAssistantProps {
  context: AIAssistantContext;
}

interface ChatEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  answer?: AIAssistantAnswer;
}

const QUICK_ACTIONS: Array<{
  mode: AIAssistantMode;
  label: string;
  prompt: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    mode: 'EXPLICAR_QUESTAO',
    label: 'Explicar questão',
    prompt: 'Explique a questão atual em linguagem simples, mostre a pegadinha da Cebraspe, FCC e FGV e diga por que cada alternativa está certa ou errada.',
    icon: HelpCircle,
  },
  {
    mode: 'PLANO_ESTUDO',
    label: 'Plano personalizado',
    prompt: 'Analise meu desempenho e monte um plano prático de estudo para os próximos 7 dias, priorizando o que mais pode elevar minha nota.',
    icon: Target,
  },
  {
    mode: 'REVISAR_ERROS',
    label: 'Revisar meus erros',
    prompt: 'Use meus temas com erro para criar uma revisão curta, com comparações, pegadinhas e uma ordem de prioridade.',
    icon: Brain,
  },
  {
    mode: 'FLASHCARDS',
    label: 'Criar flashcards',
    prompt: 'Crie flashcards objetivos, de nível médio, no estilo Cebraspe, FCC e FGV, sobre o tema que estou estudando agora.',
    icon: Layers3,
  },
  {
    mode: 'TREINO_RAPIDO',
    label: 'Treino rápido',
    prompt: 'Crie uma questão-base sobre o contexto atual e suas três versões: Cebraspe Certo/Errado, FCC A-E e FGV A-E. Explique os gabaritos e identifique como treino autoral provisório.',
    icon: GraduationCap,
  },

];

const createId = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export default function AIAssistant({ context }: AIAssistantProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AIAssistantMode>('DUVIDA');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatEntry[]>([]);
  const controllerRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const currentModeLabel = useMemo(
    () => QUICK_ACTIONS.find((item) => item.mode === mode)?.label || 'Tirar dúvida',
    [mode],
  );

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.classList.add('inss-ai-is-open');

    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 220);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        controllerRef.current?.abort();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      document.body.classList.remove('inss-ai-is-open');
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading, error, open]);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const submit = async (message = input, selectedMode = mode) => {
    const cleaned = message.trim();
    if (!cleaned || loading) return;

    const conversationHistory: AIConversationTurn[] = messages
      .slice(-12)
      .map((entry) => ({ role: entry.role, text: entry.text }));

    setOpen(true);
    setError(null);
    setInput('');
    setMode(selectedMode);
    setMessages((previous) => [...previous, { id: createId(), role: 'user', text: cleaned }]);
    setLoading(true);

    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    try {
      const answer = await askInssAssistant(selectedMode, cleaned, context, conversationHistory, controller.signal);
      setMessages((previous) => [
        ...previous,
        { id: createId(), role: 'assistant', text: answer.resposta, answer },
      ]);
    } catch (requestError) {
      if ((requestError as Error)?.name !== 'AbortError') {
        setError(requestError instanceof Error ? requestError.message : 'Não foi possível consultar a IA.');
      }
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null;
      setLoading(false);
      window.setTimeout(() => inputRef.current?.focus(), 80);
    }
  };

  const close = () => {
    controllerRef.current?.abort();
    setOpen(false);
  };

  const clearChat = () => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setLoading(false);
    setMessages([]);
    setError(null);
    setInput('');
    setMode('DUVIDA');
    window.setTimeout(() => inputRef.current?.focus(), 50);
  };

  const assistantUi = (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inss-ai-trigger"
          aria-label="Abrir INSS IA"
          aria-haspopup="true"
          title="Abrir INSS IA"
        >
          <span className="inss-ai-trigger-icon" aria-hidden="true">
            <Bot className="h-5 w-5" />
            <span className="inss-ai-trigger-status" />
          </span>
          <span className="inss-ai-trigger-short">IA</span>
          <span className="inss-ai-trigger-long">INSS IA</span>
        </button>
      )}

      <AnimatePresence>
        {open && (
          <div className="inss-ai-layer" data-inss-ai-root="true">
            <motion.button
              type="button"
              aria-label="Fechar INSS IA"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={close}
              className="inss-ai-backdrop"
            />

            <motion.div
              initial={{ opacity: 0, x: 36, scale: 0.985 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.99 }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="inss-ai-panel"
              role="region"
              aria-label="Assistente INSS IA"
            >
              <div className="inss-ai-header">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="inss-ai-logo">
                    <Bot className="h-6 w-6" />
                  </div>
                  <div className="min-w-0">
                    <p className="inss-ai-eyebrow">Assistente do Técnico do Seguro Social</p>
                    <h2 className="truncate text-xl font-black text-white">INSS IA</h2>
                    <p className="mt-1 truncate text-xs font-semibold text-slate-300">Técnico do Seguro Social • nível médio • três bancas</p>
                  </div>
                </div>
                <div className="inss-ai-header-actions">
                  <button
                    type="button"
                    onClick={clearChat}
                    className="inss-ai-clear"
                    aria-label="Limpar conversa"
                    title="Limpar conversa"
                    disabled={messages.length === 0 && !error && !loading}
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Limpar</span>
                  </button>
                  <button type="button" onClick={close} className="inss-ai-close" aria-label="Fechar assistente">
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <div className="inss-ai-actions">
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {QUICK_ACTIONS.map((action) => {
                    const Icon = action.icon;
                    const disabled = loading || (action.mode === 'EXPLICAR_QUESTAO' && !context.questaoAtual);
                    return (
                      <button
                        key={action.mode}
                        type="button"
                        onClick={() => void submit(action.prompt, action.mode)}
                        disabled={disabled}
                        title={action.mode === 'EXPLICAR_QUESTAO' && !context.questaoAtual ? 'Abra uma questão para usar esta ação.' : action.label}
                        className="inss-ai-action-button"
                      >
                        <Icon className="h-4 w-4" />
                        {action.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="inss-ai-messages" aria-live="polite">
                {messages.length === 0 && (
                  <div className="rounded-[2rem] border border-blue-100 bg-gradient-to-br from-white to-blue-50 p-5 sm:p-6">
                    <div className="flex items-center gap-3">
                      <div className="rounded-2xl bg-blue-600 p-3 text-white"><MessageCircle className="h-5 w-5" /></div>
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-500">Pode usar em todo o sistema</p>
                        <h3 className="text-lg font-black text-slate-950">Pergunte, revise e treine</h3>
                      </div>
                    </div>
                    <p className="mt-4 text-sm leading-7 text-slate-600">
                      A IA recebe apenas o contexto necessário da tela, seu desempenho agregado e os temas do caderno de erros. Ela pode explicar questões, montar planos, criar flashcards, preparar treinos rápidos e revisar fundamentos.
                    </p>
                  </div>
                )}

                {messages.map((message) => (
                  <div key={message.id} className={message.role === 'user' ? 'ml-6 sm:ml-10' : 'mr-1 sm:mr-3'}>
                    <div className={`rounded-3xl p-4 ${message.role === 'user' ? 'bg-blue-600 text-white' : 'border border-slate-200 bg-white text-slate-700 shadow-sm'}`}>
                      <p className="whitespace-pre-wrap text-sm leading-7">{message.text}</p>
                    </div>

                    {message.answer && (
                      <div className="mt-3 space-y-3">
                        {message.answer.fallback_ativo && (
                          <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
                            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                            <div>
                              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-700">Reserva Groq utilizada</p>
                              <p className="mt-1 text-sm font-semibold leading-6">{message.answer.aviso_provedor || 'A OpenAI principal não respondeu e esta resposta foi gerada pela reserva Groq.'}</p>
                            </div>
                          </div>
                        )}

                        {message.answer.resumo && (
                          <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-600">Resumo de prova</p>
                            <p className="mt-2 text-sm font-semibold leading-6 text-slate-700">{message.answer.resumo}</p>
                          </div>
                        )}

                        {message.answer.proximos_passos.length > 0 && (
                          <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-700">Próximos passos</p>
                            <div className="mt-3 space-y-2">
                              {message.answer.proximos_passos.map((step, index) => (
                                <div key={`${message.id}-step-${index}`} className="flex gap-2 text-sm text-slate-700">
                                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                                  <span>{step}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {message.answer.flashcards.length > 0 && (
                          <div className="rounded-2xl border border-violet-100 bg-violet-50 p-4">
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-violet-700">Flashcards</p>
                            <div className="mt-3 space-y-2">
                              {message.answer.flashcards.map((card, index) => (
                                <details key={`${message.id}-card-${index}`} className="group rounded-2xl bg-white p-3">
                                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-black text-slate-900">
                                    {card.frente}
                                    <ChevronDown className="h-4 w-4 shrink-0 transition group-open:rotate-180" />
                                  </summary>
                                  <p className="mt-3 border-t border-slate-100 pt-3 text-sm leading-6 text-slate-600">{card.verso}</p>
                                </details>
                              ))}
                            </div>
                          </div>
                        )}

                        {message.answer.questoes_treino.length > 0 && (
                          <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4">
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-700">Treino rápido gerado pela IA</p>
                            <div className="mt-3 space-y-3">
                              {message.answer.questoes_treino.map((question, index) => (
                                <details key={`${message.id}-question-${index}`} className="group rounded-2xl bg-white p-4">
                                  <summary className="cursor-pointer list-none text-sm font-black leading-6 text-slate-900">
                                    {index + 1}. {question.banca} · {question.enunciado}
                                  </summary>
                                  <ol className="mt-3 space-y-2 text-sm text-slate-600">
                                    {question.alternativas.map((option, optionIndex) => (
                                      <li key={`${message.id}-${index}-${optionIndex}`}><strong>{question.formato==='CERTO_ERRADO' ? '' : String.fromCharCode(65 + optionIndex)+')'}</strong> {option.replace(/^\s*[A-E]\s*[).:\-]\s*/i, '')}</li>
                                    ))}
                                  </ol>
                                  <div className="mt-4 rounded-xl bg-slate-100 p-3 text-sm text-slate-700">
                                    <strong>Gabarito: {question.resposta_correta}.</strong> {question.explicacao}
                                  </div>
                                </details>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}

                {loading && (
                  <div className="mr-8 flex items-center gap-3 rounded-3xl border border-slate-200 bg-white p-4 text-sm font-bold text-slate-600 shadow-sm">
                    <LoaderCircle className="h-5 w-5 animate-spin text-blue-600" />
                    Analisando o edital, seu contexto e os padrões de banca...
                  </div>
                )}

                {error && (
                  <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-bold text-rose-700">
                    {error}
                    <button type="button" onClick={() => setError(null)} className="mt-3 block text-xs font-black underline">Fechar aviso</button>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <div className="inss-ai-footer">
                <div className="mb-2 flex items-center justify-between gap-3 text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">
                  <span>{currentModeLabel}</span>
                  <span>{context.bancoQuestoes} questões</span>
                </div>
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    void submit();
                  }}
                  className="flex items-end gap-2"
                >
                  <textarea
                    ref={inputRef}
                    value={input}
                    onChange={(event) => setInput(event.target.value.slice(0, 4000))}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault();
                        void submit();
                      }
                    }}
                    placeholder="Ex.: explique carência x qualidade de segurado como a Cebraspe, FCC e FGV costuma cobrar..."
                    rows={2}
                    className="inss-ai-input"
                  />
                  <button
                    type="submit"
                    disabled={loading || !input.trim()}
                    className="inss-ai-send"
                    aria-label="Enviar pergunta"
                  >
                    {loading ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
                  </button>
                </form>
                <p className="mt-2 text-[10px] leading-4 text-slate-400">A IA pode cometer erros. Confira datas, artigos e regras na legislação indicada no edital.</p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(assistantUi, document.body);
}
