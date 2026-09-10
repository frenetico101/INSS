import type { Question } from '../data/questions';
import {INSS_SIMULATIONS,INSS_QUESTION_BANK_METHODOLOGY as METHOD,type Board,type InssSimulation} from '../data/inssSimulationsMeta';
type Props={board:Board;onBoard:(b:Board)=>void;questions:Question[];categories:{id:string;name:string}[];onSimulation:(s:InssSimulation)=>void;onMixed:(n:20|40)=>void;onCategory:(id:string)=>void};
export default function BankPracticeView(p:Props){
 const pool=p.questions.filter(q=>q.banca===p.board);
 return <div className="space-y-6">
  <section className="rounded-3xl bg-slate-950 p-6 sm:p-8 text-white space-y-4">
   <p className="text-xs uppercase tracking-widest text-cyan-300 font-black">INSS · Técnico do Seguro Social</p>
   <h2 className="text-3xl font-black">Um conteúdo, três bancas</h2>
   <p className="text-slate-300 leading-7">{METHOD.baseQuestions} questões-base · {METHOD.totalVersions} versões comentadas · 12 simulados. Questões autorais inspiradas em estruturas de provas anteriores, com fontes e comparação após a resposta.</p>
   <p className="text-sm text-amber-200">Preparação pré-edital. Cebraspe, FCC e FGV são hipóteses; nenhuma é apresentada como banca confirmada.</p>
   <a href="/pesquisa.html" target="_blank" rel="noopener noreferrer" className="inline-flex rounded-xl border border-white/30 px-4 py-2 text-sm font-bold hover:bg-white/10">Consultar pesquisa e fontes ↗</a>
  </section>
  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" role="group" aria-label="Banca de treino">{(['CEBRASPE','FCC','FGV'] as Board[]).map(b=><button key={b} onClick={()=>p.onBoard(b)} aria-pressed={p.board===b} className={`rounded-2xl p-5 text-left border-2 ${p.board===b?'border-blue-600 bg-blue-50':'border-slate-200 bg-white'}`}><strong className="block">{b}</strong><span className="text-sm text-slate-600">{b==='CEBRASPE'?'Certo/Errado · +1 / −1':'Alternativas A–E · +1 / 0'}</span></button>)}</div>
  <section className="grid sm:grid-cols-2 gap-4">{INSS_SIMULATIONS.filter(s=>s.banca===p.board).map(s=><button key={s.id} onClick={()=>p.onSimulation(s)} className="rounded-3xl bg-white border border-slate-200 p-6 text-left shadow-sm hover:border-blue-400">
    <h3 className="font-black text-xl">{s.title}</h3><p className="mt-2 text-slate-600">{s.generalCount+s.specificCount} questões · {s.durationMinutes} min</p><p className="mt-1 text-sm">{s.generalCount} gerais + {s.specificCount} específicas</p><p className="mt-2 text-xs font-bold text-blue-700">{s.subtitle}</p><p className="mt-3 text-sm">Iniciar com gabarito oculto →</p>
  </button>)}</section>
  <p className="text-xs text-slate-500">Cada simulado contém núcleos distintos. Há reutilização de questões entre simulados da mesma banca. FCC e FGV usam composição e duração pedagógicas; Cebraspe segue a matriz objetiva de 2022.</p>
  <div className="flex flex-wrap gap-3">{([20,40] as const).map(n=><button key={n} onClick={()=>p.onMixed(n)} className="rounded-xl bg-blue-600 px-5 py-3 font-bold text-white">Treino livre de {n} questões</button>)}</div>
  <section className="rounded-3xl border border-slate-200 bg-white p-6"><h3 className="font-black text-xl">Treinar por matéria · {p.board}</h3><div className="grid sm:grid-cols-2 gap-3 mt-4">{p.categories.map(c=><button key={c.id} onClick={()=>p.onCategory(c.id)} disabled={!pool.length} className="rounded-xl bg-slate-50 p-4 text-left hover:bg-blue-50 disabled:opacity-50"><strong className="block">{c.name}</strong><span className="text-sm text-slate-500">{pool.filter(q=>q.category===c.id).length} questões</span></button>)}</div></section>
 </div>;
}
