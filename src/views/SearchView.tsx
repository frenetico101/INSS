import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Brain, Filter, Layers3, Radar, Search, Sparkles, Target, Volume2 } from 'lucide-react';

type SearchMode = 'ALL' | 'QUESTOES' | 'RESUMOS' | 'ARMADILHAS' | 'ARTIGOS';

type LocalSearchDocument = {
  id: string;
  docType: 'questao' | 'conteudo';
  title: string;
  text: string;
  moreInfo?: string;
  questionId?: number;
  source?: string;
  tema?: string;
  artigo?: string;
  pitfall?: string;
  score?: number;
  origin?: 'native' | 'fallback';
};

const SEARCH_PRESETS = [{"label": "Segurados", "query": "segurado", "reason": "Filiação, categorias e atividade remunerada."}, {"label": "Carência", "query": "carência", "reason": "Contagem, dispensa e diferenças para qualidade."}, {"label": "BPC", "query": "BPC", "reason": "Assistência, renda e deficiência."}, {"label": "Custeio", "query": "contribuição", "reason": "Salário de contribuição, limites e arrecadação."}, {"label": "Português", "query": "crase", "reason": "Regência, artigo e acento grave."}, {"label": "Ética", "query": "ética", "reason": "Conduta funcional e comissões."}, {"label": "Informática", "query": "backup", "reason": "Segurança e restauração."}, {"label": "Lógica", "query": "condicional", "reason": "Equivalências e negação."}];

const SEARCH_RITUAL = ["Busque o tópico ou fundamento.", "Escolha questões, resumos ou artigos.", "Confira a fonte e transforme o erro em regra de revisão."];

const QUERY_DICTIONARY = [{"terms": ["bpc", "loas"], "diagnosis": "BPC é assistencial; não exige contribuição ao RGPS.", "recovery": ["BPC", "LOAS"]}];

const SYNONYM_GROUPS = [["bpc", "loas", "assistência"], ["rgps", "segurado", "previdência"], ["custeio", "contribuição"], ["crase", "regência"]];

const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9ºª§\s]/g, ' ').replace(/\s+/g, ' ').trim();
const tokensOf = (value: string) => normalize(value).split(' ').filter((token) => token.length >= 2);

const expandQueryTokens = (query: string) => {
  const base = tokensOf(query);
  const expanded = new Set(base);
  base.forEach((token) => SYNONYM_GROUPS.forEach((group) => { if (group.map(normalize).includes(token)) group.forEach((synonym) => expanded.add(normalize(synonym))); }));
  return Array.from(expanded);
};

const inferQueryMatch = (query: string) => {
  const normalized = normalize(query);
  return QUERY_DICTIONARY.find((item) => item.terms.some((term) => normalized.includes(normalize(term))));
};

const inferQueryDiagnosis = (query: string) => {
  const found = inferQueryMatch(query);
  if (found) return found.diagnosis;
  if (query.trim().length < 3) return 'Digite pelo menos 3 caracteres. Para máxima precisão, use tema + conceito rival ou artigo.';
  return 'Busca ampla: o sistema tenta combinar termo exato, sinônimos, tema, artigo, pegadinha e conteúdo dos resumos.';
};

const buildLocalDocuments = (questions: any[] = [], studyContent: any[] = [], getQuestionMeta?: (question: any) => any): LocalSearchDocument[] => {
  const docs: LocalSearchDocument[] = [];
  questions.forEach((question) => {
    const meta = typeof getQuestionMeta === 'function' ? getQuestionMeta(question) : {};
    docs.push({ id: `fallback-question-${question.id}`, docType: 'questao', title: `${meta.tema ?? question.tema ?? question.category ?? 'Questão'} • ${question.source ?? 'banca'}`, text: question.text ?? '', moreInfo: question.explanation ?? meta.comentario?.simples ?? '', questionId: question.id, source: question.source, tema: meta.tema ?? question.tema ?? question.category, artigo: meta.artigo ?? question.artigo, pitfall: meta.pitfall ?? question.pitfall, origin: 'fallback' });
  });
  studyContent.forEach((category, categoryIndex) => category.topics?.forEach((topic: any, topicIndex: number) => topic.content?.forEach((item: any, itemIndex: number) => {
    docs.push({ id: `fallback-content-${categoryIndex}-${topicIndex}-${itemIndex}`, docType: 'conteudo', title: `${category.name ?? 'Conteúdo'} • ${topic.title}`, text: item.text ?? '', moreInfo: item.moreInfo ?? '', tema: category.name, artigo: String(item.moreInfo ?? item.text ?? '').match(/Art\.\s*\d+[ºA-Z\-]*/i)?.[0], pitfall: item.quickTheory?.pegadinha ?? '', source: 'Conteúdo estratégico', origin: 'fallback' });
  })));
  return docs;
};

const scoreDocument = (doc: LocalSearchDocument, query: string) => {
  const q = normalize(query);
  const terms = expandQueryTokens(query);
  const title = normalize(doc.title ?? '');
  const text = normalize(`${doc.title ?? ''} ${doc.text ?? ''} ${doc.moreInfo ?? ''} ${doc.tema ?? ''} ${doc.artigo ?? ''} ${doc.pitfall ?? ''} ${doc.source ?? ''}`);
  if (!q || terms.length === 0) return 0;
  let score = 0;
  if (text.includes(q)) score += 40;
  if (title.includes(q)) score += 30;
  terms.forEach((term) => { if (title.includes(term)) score += 12; if (text.includes(term)) score += 6; if (normalize(doc.tema ?? '').includes(term)) score += 10; if (normalize(doc.pitfall ?? '').includes(term)) score += 12; if (normalize(doc.artigo ?? '').includes(term)) score += 8; });
  score += terms.filter((term) => text.includes(term)).length * 4;
  if (doc.docType === 'questao') score += 4;
  if (doc.pitfall) score += 3;
  if (doc.artigo) score += 2;
  return score;
};

const dedupeResults = (items: LocalSearchDocument[]) => {
  const map = new Map<string, LocalSearchDocument>();
  items.forEach((item) => {
    const key = item.questionId ? `q-${item.questionId}` : `${item.docType}-${normalize(item.title)}-${normalize(item.text).slice(0, 80)}`;
    const previous = map.get(key);
    if (!previous || (item.score ?? 0) > (previous.score ?? 0)) map.set(key, item);
  });
  return Array.from(map.values());
};

const relevanceBadge = (result: any) => {
  if (result.origin === 'fallback') return 'Busca ampliada';
  if (result.docType === 'questao' && result.pitfall && result.artigo) return 'Alta precisão';
  if (result.docType === 'questao' && result.pitfall) return 'Pegadinha forte';
  if (result.artigo) return 'Base normativa';
  return result.docType === 'questao' ? 'Questão útil' : 'Resumo estratégico';
};

const docTypeLabel = (result: any) => result.docType === 'questao' ? 'Questão banca do acervo' : 'Resumo estratégico';

export default function SearchView({ ctx }: { ctx: any }) {
  const { searchQuery, setSearchQuery, searchResults, speak, openSingleQuestion, QUESTIONS = [], STUDY_CONTENT = [], getQuestionMeta } = ctx;
  const [mode, setMode] = useState<SearchMode>('ALL');
  const localDocuments = useMemo(() => buildLocalDocuments(QUESTIONS, STUDY_CONTENT, getQuestionMeta), [QUESTIONS, STUDY_CONTENT, getQuestionMeta]);
  const fallbackResults = useMemo(() => {
    if (searchQuery.trim().length <= 2) return [];
    return localDocuments.map((doc) => ({ ...doc, score: scoreDocument(doc, searchQuery), origin: 'fallback' as const })).filter((doc) => (doc.score ?? 0) >= 12).sort((a, b) => (b.score ?? 0) - (a.score ?? 0)).slice(0, 24);
  }, [localDocuments, searchQuery]);
  const effectiveResults = useMemo(() => dedupeResults([...(searchResults ?? []).map((item: any) => ({ ...item, origin: 'native' as const, score: 999 })), ...fallbackResults]).slice(0, 24), [searchResults, fallbackResults]);
  const filteredResults = useMemo(() => effectiveResults.filter((result: any) => mode === 'QUESTOES' ? result.docType === 'questao' : mode === 'RESUMOS' ? result.docType !== 'questao' : mode === 'ARMADILHAS' ? Boolean(result.pitfall) : mode === 'ARTIGOS' ? Boolean(result.artigo) : true), [effectiveResults, mode]);
  const resultStats = useMemo(() => ({ questoes: effectiveResults.filter((r: any) => r.docType === 'questao').length, resumos: effectiveResults.filter((r: any) => r.docType !== 'questao').length, armadilhas: effectiveResults.filter((r: any) => r.pitfall).length, artigos: effectiveResults.filter((r: any) => r.artigo).length }), [effectiveResults]);
  const queryDiagnosis = useMemo(() => inferQueryDiagnosis(searchQuery), [searchQuery]);
  const hasQuery = searchQuery.trim().length > 2;
  const modeButtons: { id: SearchMode; label: string; count?: number }[] = [{ id: 'ALL', label: 'Tudo', count: effectiveResults.length }, { id: 'QUESTOES', label: 'Questões', count: resultStats.questoes }, { id: 'RESUMOS', label: 'Resumos', count: resultStats.resumos }, { id: 'ARMADILHAS', label: 'Pegadinhas', count: resultStats.armadilhas }, { id: 'ARTIGOS', label: 'Artigos', count: resultStats.artigos }];

  return (
    <motion.div key="search" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="space-y-8 pb-12">
      <section className="relative overflow-hidden rounded-[2.5rem] border border-blue-100 bg-gradient-to-br from-slate-950 via-blue-950 to-blue-600 p-7 text-white shadow-2xl shadow-blue-950/20 md:p-9">
        <div className="relative z-10 grid gap-7 xl:grid-cols-[1.25fr_0.75fr] xl:items-end">
          <div><div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-[11px] font-black uppercase tracking-[0.24em] text-blue-100 backdrop-blur"><Sparkles className="h-4 w-4" /> Busca semântica do edital</div><h2 className="mt-5 max-w-4xl text-4xl font-black tracking-tight md:text-5xl">Radar de revisão do Técnico do Seguro Social</h2><p className="mt-4 max-w-4xl text-sm leading-7 text-blue-100 md:text-base">Busca por questões, resumos, artigos e pegadinhas, com foco somente no edital de Técnico do Seguro Social — Técnico do Seguro Social.</p></div>
          <div className="grid grid-cols-2 gap-3"><div className="rounded-3xl border border-white/15 bg-white/10 p-4 backdrop-blur"><p className="text-[10px] font-black uppercase tracking-[0.22em] text-blue-100">Resultados</p><p className="mt-2 text-4xl font-black">{effectiveResults.length}</p></div><div className="rounded-3xl border border-white/15 bg-white/10 p-4 backdrop-blur"><p className="text-[10px] font-black uppercase tracking-[0.22em] text-blue-100">Questões</p><p className="mt-2 text-4xl font-black">{resultStats.questoes}</p></div></div>
        </div>
      </section>
      <section className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm md:p-7">
        <div className="relative"><Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={24} /><input type="text" placeholder="Pesquise: segurado, carência, BPC, contribuição, crase, proposição..." className="w-full rounded-[1.5rem] border border-slate-200 bg-slate-50 py-5 pl-14 pr-6 text-base font-bold text-slate-900 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50 md:text-lg" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} autoFocus /></div>
        <div className="mt-4 flex flex-wrap gap-2">{SEARCH_PRESETS.map((preset) => (<button key={preset.label} onClick={() => { setMode('ALL'); setSearchQuery(preset.query); }} className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-left text-xs font-black text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700" title={preset.reason}>{preset.label}</button>))}</div>
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_0.85fr]"><div className="rounded-3xl border border-blue-100 bg-blue-50 p-4"><div className="flex items-start gap-3"><div className="rounded-2xl bg-white p-3 text-blue-600 shadow-sm"><Brain className="h-5 w-5" /></div><div><p className="text-[10px] font-black uppercase tracking-[0.22em] text-blue-500">Diagnóstico da busca</p><p className="mt-2 text-sm leading-6 text-slate-700">{queryDiagnosis}</p></div></div></div><div className="rounded-3xl border border-amber-100 bg-amber-50 p-4"><div className="flex items-start gap-3"><div className="rounded-2xl bg-white p-3 text-amber-600 shadow-sm"><Target className="h-5 w-5" /></div><div><p className="text-[10px] font-black uppercase tracking-[0.22em] text-amber-600">Como buscar para ganhar ponto</p><p className="mt-2 text-sm leading-6 text-slate-700">Use <strong>par rival + detalhe crítico</strong>. Ex.: “carência incapacidade”, “BPC renda”, “segurado facultativo”.</p></div></div></div></div>
      </section>
      <div className="grid grid-cols-1 gap-7 xl:grid-cols-[0.82fr_1.18fr]"><aside className="space-y-7"><section className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm md:p-6"><div className="flex items-center gap-3"><div className="rounded-2xl bg-slate-950 p-3 text-white"><Filter className="h-5 w-5" /></div><div><p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Filtros inteligentes</p><h3 className="text-xl font-black text-slate-950">Refinar resultado</h3></div></div><div className="mt-5 grid grid-cols-2 gap-2">{modeButtons.map((button) => (<button key={button.id} onClick={() => setMode(button.id)} disabled={!hasQuery || effectiveResults.length === 0} className={`rounded-2xl px-4 py-3 text-left text-xs font-black transition disabled:cursor-not-allowed disabled:opacity-40 ${mode === button.id ? 'bg-blue-600 text-white shadow-lg shadow-blue-100' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}><span className="block">{button.label}</span><span className={`mt-1 block text-lg ${mode === button.id ? 'text-white' : 'text-slate-950'}`}>{button.count ?? 0}</span></button>))}</div></section><section className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm md:p-6"><div className="flex items-center gap-3"><div className="rounded-2xl bg-amber-50 p-3 text-amber-600"><Radar className="h-5 w-5" /></div><div><p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-600">Ritual de busca</p><h3 className="text-xl font-black text-slate-950">Como usar sem perder tempo</h3></div></div><div className="mt-5 space-y-3">{SEARCH_RITUAL.map((item, index) => (<div key={item} className="rounded-2xl border border-slate-200 bg-slate-50 p-4"><div className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-xs font-black text-white">{index + 1}</span><p className="text-sm leading-6 text-slate-700">{item}</p></div></div>))}</div></section></aside><main className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm md:p-7"><div className="flex flex-col gap-3 border-b border-slate-100 pb-5 md:flex-row md:items-center md:justify-between"><div><p className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.22em] text-blue-600"><Layers3 className="h-4 w-4" />Resultados ranqueados</p><h3 className="mt-2 text-2xl font-black text-slate-950">{hasQuery ? `${filteredResults.length} item(ns) encontrados` : 'Digite para iniciar o radar'}</h3></div>{hasQuery && <button onClick={() => speak(`Busca por ${searchQuery}. ${queryDiagnosis}`)} className="inline-flex items-center gap-2 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs font-black text-blue-700 transition hover:bg-blue-100"><Volume2 className="h-4 w-4" /> Ouvir diagnóstico</button>}</div><div className="mt-5 space-y-4">{filteredResults.length > 0 ? filteredResults.map((res: any, i: number) => (<motion.div key={res.id} initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }} className="rounded-[1.75rem] border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-5 transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-100/50 md:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest ${res.docType === 'questao' ? 'bg-slate-950 text-white' : 'bg-blue-100 text-blue-700'}`}>{docTypeLabel(res)}</span><span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-emerald-700">{relevanceBadge(res)}</span>{res.tema && <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[10px] font-black uppercase tracking-widest text-slate-600">{res.tema}</span>}{res.artigo && <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-amber-700">{res.artigo}</span>}</div><div className="flex items-center gap-2"><button onClick={() => speak(`${res.title}. ${res.text}. ${res.moreInfo ?? ''}`)} className="rounded-2xl border border-slate-200 bg-white p-3 text-slate-400 transition hover:border-blue-200 hover:text-blue-600"><Volume2 size={16} /></button>{res.docType === 'questao' && res.questionId && <button onClick={() => openSingleQuestion(res.questionId!)} className="inline-flex items-center gap-2 rounded-2xl bg-slate-950 px-4 py-3 text-xs font-black text-white transition hover:bg-blue-600">Abrir questão <ArrowUpRight className="h-4 w-4" /></button>}</div></div><h4 className="mt-4 text-xl font-black leading-snug text-slate-950">{res.title}</h4><p className="mt-3 text-base leading-7 text-slate-700">{res.text}</p>{res.moreInfo && <p className="mt-3 rounded-2xl bg-slate-100 p-4 text-sm leading-6 text-slate-600">{res.moreInfo}</p>}{res.pitfall && <div className="mt-4 rounded-2xl border border-rose-100 bg-rose-50 p-3 text-sm font-bold text-rose-700">Pegadinha: {res.pitfall}</div>}</motion.div>)) : <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center"><p className="text-lg font-black text-slate-900">Nenhum resultado ainda</p><p className="mt-2 text-sm text-slate-500">Use um par rival do edital para aumentar a precisão da busca.</p></div>}</div></main></div>
    </motion.div>
  );
}
