import { motion } from 'motion/react';
import { ArrowLeft, Sparkles } from 'lucide-react';
import MindMap from '../components/MindMap';

export default function MindMapView({ ctx }: { ctx: any }) {
  const { setView, mapNodes, mapEdges } = ctx;
  return (
    <motion.div
      key="mapa-mental"
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      className="space-y-6 pb-12"
    >
      <div className="flex flex-col gap-3 rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm md:flex-row md:items-center md:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-blue-700">
            <Sparkles className="h-4 w-4" /> mapa visual premium
          </div>
          <h2 className="mt-2 text-2xl font-black text-slate-950">Painel de estudo em camadas</h2>
          <p className="mt-1 text-sm leading-6 text-slate-500">Recriado para textos longos: nada fica escondido, cortado ou terminado com reticências.</p>
        </div>
        <button onClick={() => setView('CONTEUDO')} className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-black text-slate-700 hover:bg-slate-50">
          <ArrowLeft className="h-4 w-4" /> Voltar para Sistema de Estudos
        </button>
      </div>
      <MindMap nodes={mapNodes} edges={mapEdges} />
    </motion.div>
  );
}
