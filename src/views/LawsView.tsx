import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, BookOpenCheck, CheckCircle2, FileText, Gavel, Landmark, Layers, Link2, ShieldAlert, Target } from 'lucide-react';
import { LAW_DRY_RUN, LawDryRunItem, LawPriority } from '../data/lawDryRun';

const PRIORITY_STYLE: Record<LawPriority, string> = {
  ALTÍSSIMA: 'bg-rose-50 text-rose-700 border-rose-200',
  ALTA: 'bg-amber-50 text-amber-700 border-amber-200',
  MÉDIA: 'bg-blue-50 text-blue-700 border-blue-200',
};

const AXIS_ORDER = ['Todos', ...Array.from(new Set(LAW_DRY_RUN.map((item) => item.axis)))];

const LawCard = ({ item }: { item: LawDryRunItem }) => (
  <motion.article layout className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm">
    <div className="border-b border-slate-100 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-6 text-white">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] ${PRIORITY_STYLE[item.priority]}`}>{item.priority}</span>
            <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-cyan-100">{item.axis}</span>
          </div>
          <h3 className="mt-3 text-2xl font-black tracking-tight">{item.title}</h3>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">{item.whyItMatters}</p>
        </div>
        <a href={item.officialUrl} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-2 rounded-2xl border border-white/15 bg-white px-4 py-2 text-xs font-black text-slate-900 transition hover:scale-[1.02]">
          Fonte oficial <ArrowUpRight size={14} />
        </a>
      </div>
    </div>

    <div className="grid gap-5 p-6 xl:grid-cols-[0.9fr_1.1fr]">
      <section className="space-y-4">
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-700"><CheckCircle2 size={14} /> Decore primeiro</div>
          <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-700">
            {item.mustKnow.map((point) => <li key={point} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />{point}</li>)}
          </ul>
        </div>

        <div className="rounded-2xl border border-rose-100 bg-rose-50 p-4">
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-rose-700"><ShieldAlert size={14} /> Pares que a banca troca</div>
          <div className="mt-3 flex flex-wrap gap-2">
            {item.confusionPairs.map((pair) => <span key={pair} className="rounded-full bg-white px-3 py-1 text-xs font-bold text-rose-700 shadow-sm">{pair}</span>)}
          </div>
        </div>

        <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-4">
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-indigo-700"><FileText size={14} /> Aplicação no estudo</div>
          <p className="mt-3 text-sm leading-6 text-slate-700">{item.studyUse}</p>
        </div>
      </section>

      <section className="space-y-4">
        {item.articleFocus.map((focus) => (
          <div key={`${item.id}-${focus.label}`} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">{focus.article}</p>
                <h4 className="mt-1 text-base font-black text-slate-900">{focus.label}</h4>
              </div>
              <Target className="h-5 w-5 text-blue-600" />
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              <div className="rounded-xl bg-white p-3 text-xs leading-5 text-slate-700"><strong className="block text-slate-950">Como estudar</strong>{focus.studyCommand}</div>
              <div className="rounded-xl bg-white p-3 text-xs leading-5 text-slate-700"><strong className="block text-rose-700">Pegadinha</strong>{focus.bankTrap}</div>
              <div className="rounded-xl bg-white p-3 text-xs leading-5 text-slate-700"><strong className="block text-blue-700">Recall ativo</strong>{focus.activeRecall}</div>
            </div>
          </div>
        ))}
      </section>
    </div>
  </motion.article>
);

export default function LawsView() {
  const [axis, setAxis] = useState('Todos');
  const filtered = useMemo(() => axis === 'Todos' ? LAW_DRY_RUN : LAW_DRY_RUN.filter((item) => item.axis === axis), [axis]);

  return (
    <motion.div key="leis" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-8 pb-12">
      <section className="relative overflow-hidden rounded-[2.4rem] bg-slate-950 p-8 text-white shadow-2xl">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(14,165,233,0.35),transparent_38%),radial-gradient(circle_at_85%_10%,rgba(168,85,247,0.28),transparent_35%)]" />
        <div className="relative z-10 max-w-4xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/30 bg-cyan-400/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.22em] text-cyan-200"><Landmark size={14} /> Lei seca guiada</div>
          <h2 className="mt-4 text-4xl font-black tracking-tight md:text-5xl">Normas oficiais, artigo-alvo e pegadinha provável</h2>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-300">Esta aba deixa de ser apenas resumo e passa a funcionar como roteiro de lei seca: fonte oficial, recorte do edital, comandos de estudo, armadilhas de prova e revisão objetiva.</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/10 p-4"><BookOpenCheck className="h-5 w-5 text-cyan-200" /><p className="mt-2 text-sm font-black">Leitura literal guiada</p></div>
            <div className="rounded-2xl border border-white/10 bg-white/10 p-4"><Gavel className="h-5 w-5 text-violet-200" /><p className="mt-2 text-sm font-black">Norma + artigo + pegadinha</p></div>
            <div className="rounded-2xl border border-white/10 bg-white/10 p-4"><Layers className="h-5 w-5 text-emerald-200" /><p className="mt-2 text-sm font-black">Uso em questões e revisões</p></div>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {AXIS_ORDER.map((item) => (
            <button key={item} onClick={() => setAxis(item)} className={axis === item ? 'rounded-2xl bg-slate-900 px-4 py-2 text-sm font-black text-white' : 'rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-bold text-slate-600 hover:bg-white'}>
              {item}
            </button>
          ))}
        </div>
      </section>

      <section className="grid gap-6">
        {filtered.map((item) => <div key={item.id}><LawCard item={item} /></div>)}
      </section>

      <section className="rounded-[2rem] border border-blue-100 bg-blue-50 p-6">
        <div className="flex items-start gap-3">
          <Link2 className="mt-1 h-5 w-5 text-blue-700" />
          <div>
            <h3 className="text-lg font-black text-blue-950">Como usar esta aba para subir nota</h3>
            <p className="mt-2 text-sm leading-7 text-blue-900">Leia uma norma por dia, responda às perguntas de recall sem olhar, faça 10 questões vinculadas ao tema e explique oralmente o fundamento. A meta não é decorar tudo: é reconhecer artigo, finalidade, exceção e pegadinha.</p>
          </div>
        </div>
      </section>
    </motion.div>
  );
}
