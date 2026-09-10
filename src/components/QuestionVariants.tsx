import { QUESTIONS, type Question } from '../data/questions';

/** Renderizar somente depois de responder ou entregar o simulado. */
export default function QuestionVariants({question}:{question:Question}){
  const variants=QUESTIONS.filter(q=>q.baseId===question.baseId);
  return <details className="mt-4 rounded-2xl border border-blue-200 bg-white p-4 text-left">
    <summary className="cursor-pointer font-bold text-blue-800">Comparar esta questão nas três bancas</summary>
    <p className="mt-3 text-xs text-slate-500">Mesmo núcleo de conhecimento, três formulações autorais. A comparação não registra uma nova tentativa.</p>
    <div className="mt-4 space-y-4">{variants.map(q=><article key={q.id} className="rounded-xl bg-slate-50 p-4">
      <h4 className="font-black">{q.banca} · {q.type==='CERTO_ERRADO'?'Certo/Errado':'A–E'}</h4>
      <p className="mt-2 whitespace-pre-line text-sm leading-6">{q.text}</p>
      {q.options && <ol className="mt-3 space-y-2 text-sm">{q.options.map((o,n)=><li key={n}>{String.fromCharCode(65+n)}) {o}</li>)}</ol>}
      <details className="mt-3"><summary className="cursor-pointer font-bold text-emerald-800">Ver gabarito e comentário</summary><p className="mt-2 text-sm">{q.type==='CERTO_ERRADO'?(q.answer?'CERTO':'ERRADO'):String.fromCharCode(65+(q.options?.indexOf(String(q.answer))??0))}. {q.explanation}</p></details>
      <div className="mt-3 flex flex-wrap gap-3">{q.officialSources?.map((url,n)=><a className="text-xs text-blue-700 underline break-all" key={url} href={url} target="_blank" rel="noreferrer">Fonte {n+1}</a>)}</div>
    </article>)}</div>
  </details>;
}
