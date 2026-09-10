import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Layers3,
  Link2,
  Network,
  Search,
  ShieldAlert,
  Sparkles,
  Target,
  Timer,
} from 'lucide-react';

export interface MindMapSection {
  title: string;
  items: string[];
  tone?: 'blue' | 'emerald' | 'amber' | 'rose' | 'violet' | 'slate';
}

export interface MindMapNode {
  id: string;
  data: {
    label: string;
    badge?: string;
    kind?: 'root' | 'mission' | 'rule' | 'checklist' | 'concept';
    priority?: string;
    minutes?: number;
    summary?: string;
    sections?: MindMapSection[];
    tags?: string[];
  };
  position: {
    x: number;
    y: number;
  };
}

export interface MindMapEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
}

interface MindMapProps {
  nodes: MindMapNode[];
  edges: MindMapEdge[];
}

const toneClasses = {
  blue: {
    card: 'border-blue-200 bg-blue-50/70',
    badge: 'bg-blue-600 text-white',
    soft: 'bg-blue-50 text-blue-700 border-blue-100',
    text: 'text-blue-700',
  },
  emerald: {
    card: 'border-emerald-200 bg-emerald-50/70',
    badge: 'bg-emerald-600 text-white',
    soft: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    text: 'text-emerald-700',
  },
  amber: {
    card: 'border-amber-200 bg-amber-50/70',
    badge: 'bg-amber-500 text-white',
    soft: 'bg-amber-50 text-amber-700 border-amber-100',
    text: 'text-amber-700',
  },
  rose: {
    card: 'border-rose-200 bg-rose-50/70',
    badge: 'bg-rose-600 text-white',
    soft: 'bg-rose-50 text-rose-700 border-rose-100',
    text: 'text-rose-700',
  },
  violet: {
    card: 'border-violet-200 bg-violet-50/70',
    badge: 'bg-violet-600 text-white',
    soft: 'bg-violet-50 text-violet-700 border-violet-100',
    text: 'text-violet-700',
  },
  slate: {
    card: 'border-slate-200 bg-slate-50/80',
    badge: 'bg-slate-900 text-white',
    soft: 'bg-slate-50 text-slate-700 border-slate-200',
    text: 'text-slate-700',
  },
};

const priorityTone = (priority?: string): keyof typeof toneClasses => {
  if (/CRITICA/i.test(priority ?? '')) return 'rose';
  if (/ALTA/i.test(priority ?? '')) return 'amber';
  if (/MEDIA/i.test(priority ?? '')) return 'blue';
  if (/MANUTENCAO/i.test(priority ?? '')) return 'emerald';
  return 'slate';
};

const cleanText = (value?: string) => String(value ?? '').replace(/\s+/g, ' ').trim();

const SectionBlock: React.FC<{ section: MindMapSection }> = ({ section }) => {
  const tone = toneClasses[section.tone ?? 'slate'];
  return (
    <div className={`rounded-2xl border p-4 ${tone.card}`}>
      <p className={`text-[10px] font-black uppercase tracking-[0.18em] ${tone.text}`}>{section.title}</p>
      <div className="mt-3 space-y-2">
        {section.items.map((item, index) => (
          <div key={`${section.title}-${index}-${item.slice(0, 22)}`} className="flex gap-2 text-sm leading-6 text-slate-700">
            <span className={`mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full ${tone.badge}`} />
            <span>{item}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const NodeCard: React.FC<{
  node: MindMapNode;
  index: number;
  expanded: boolean;
  onToggle: () => void;
}> = ({
  node,
  index,
  expanded,
  onToggle,
}) => {
  const isRoot = node.data.kind === 'root' || index === 0;
  const toneKey = isRoot ? 'slate' : priorityTone(node.data.priority);
  const tone = toneClasses[toneKey];
  const sections = node.data.sections ?? [];
  const tags = node.data.tags ?? [];

  return (
    <article className={`overflow-hidden rounded-[2rem] border bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg ${isRoot ? 'border-slate-800' : 'border-slate-200'}`}>
      <div className={isRoot ? 'bg-slate-950 p-5 text-white' : 'bg-gradient-to-r from-white to-slate-50 p-5'}>
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] ${isRoot ? 'bg-white/15 text-white' : tone.soft}`}>
                {node.data.badge ?? (isRoot ? 'Tema central' : `Camada ${index}`)}
              </span>
              {node.data.priority && (
                <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-slate-500">
                  prioridade {node.data.priority.toLowerCase()}
                </span>
              )}
              {node.data.minutes ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-slate-500">
                  <Timer className="h-3 w-3" /> {node.data.minutes} min
                </span>
              ) : null}
            </div>
            <h3 className={`mt-3 text-xl font-black leading-tight md:text-2xl ${isRoot ? 'text-white' : 'text-slate-950'}`}>{node.data.label}</h3>
            {node.data.summary && <p className={`mt-3 text-sm leading-7 ${isRoot ? 'text-slate-200' : 'text-slate-600'}`}>{node.data.summary}</p>}
          </div>

          <button
            onClick={onToggle}
            className={isRoot
              ? 'inline-flex shrink-0 items-center gap-2 rounded-2xl bg-white px-4 py-2 text-xs font-black text-slate-950'
              : 'inline-flex shrink-0 items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-black text-slate-700 hover:bg-slate-50'}
          >
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            {expanded ? 'Recolher' : 'Abrir estudo'}
          </button>
        </div>

        {tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {tags.map((tag) => <span key={tag} className={isRoot ? 'rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-slate-200' : 'rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-600'}>{tag}</span>)}
          </div>
        )}
      </div>

      {expanded && (
        <div className="grid gap-3 p-4 lg:grid-cols-2">
          {sections.length > 0 ? sections.map((section) => <SectionBlock key={`${node.id}-${section.title}`} section={section} />) : (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-600 lg:col-span-2">
              Este bloco ainda não tem detalhes cadastrados. Volte ao Sistema de Estudos para abrir a missão completa.
            </div>
          )}
        </div>
      )}
    </article>
  );
};

function RelationshipBoard({ nodes, edges }: { nodes: MindMapNode[]; edges: MindMapEdge[] }) {
  const nodeMap = useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes]);
  const visibleEdges = edges.filter((edge) => nodeMap.has(edge.source) && nodeMap.has(edge.target));
  return (
    <div className="rounded-[2rem] border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <Network className="h-5 w-5 text-blue-600" />
        <h3 className="text-lg font-black text-slate-950">Rede de relações para revisar sem decorar solto</h3>
      </div>
      <p className="mt-2 text-sm leading-6 text-slate-600">Cada linha mostra como um assunto puxa o outro. Use isso para explicar a matéria em voz alta.</p>
      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {visibleEdges.map((edge) => {
          const source = nodeMap.get(edge.source)!;
          const target = nodeMap.get(edge.target)!;
          return (
            <div key={edge.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-blue-600 p-2 text-white"><Link2 className="h-4 w-4" /></div>
                <div className="min-w-0">
                  <p className="text-xs font-black uppercase tracking-[0.18em] text-blue-600">{edge.label ?? 'Conexao de prova'}</p>
                  <p className="mt-2 text-sm font-bold leading-6 text-slate-800">{source.data.label}</p>
                  <ArrowRight className="my-2 h-4 w-4 text-slate-400" />
                  <p className="text-sm font-bold leading-6 text-slate-800">{target.data.label}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function MindMap({ nodes, edges }: MindMapProps) {
  const [query, setQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set(nodes.map((node) => node.id)));
  const [mode, setMode] = useState<'CAMADAS' | 'RELACOES'>('CAMADAS');

  const filteredNodes = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return nodes;
    return nodes.filter((node) => {
      const text = [
        node.data.label,
        node.data.summary,
        ...(node.data.tags ?? []),
        ...(node.data.sections ?? []).flatMap((section) => [section.title, ...section.items]),
      ].join(' ').toLowerCase();
      return text.includes(normalized);
    });
  }, [nodes, query]);

  const missionCount = nodes.filter((node) => node.data.kind === 'mission').length;
  const sectionCount = nodes.reduce((total, node) => total + (node.data.sections?.length ?? 0), 0);
  const fullTextCount = nodes.reduce((total, node) => total + (node.data.sections ?? []).reduce((sum, section) => sum + section.items.length, 0), 0);

  const toggle = (id: string) => {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => setExpandedIds(new Set(nodes.map((node) => node.id)));
  const collapseAll = () => setExpandedIds(new Set(nodes.slice(0, 1).map((node) => node.id)));

  if (nodes.length === 0) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-slate-500 shadow-sm">
        Nenhum conteúdo disponível para montar o mapa de estudo.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-[2.4rem] border border-slate-800 bg-slate-950 shadow-2xl shadow-slate-900/20">
        <div className="relative p-6 text-white md:p-8">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_10%,rgba(59,130,246,0.32),transparent_30%),radial-gradient(circle_at_90%_15%,rgba(16,185,129,0.22),transparent_35%),radial-gradient(circle_at_55%_100%,rgba(245,158,11,0.18),transparent_45%)]" />
          <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-end">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/30 bg-cyan-300/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.22em] text-cyan-100">
                <Sparkles className="h-4 w-4" /> Mapa de estudo visual
              </div>
              <h2 className="mt-4 max-w-4xl text-3xl font-black leading-tight md:text-5xl">Mapa reconstruído sem cortes, sem reticências e com leitura completa</h2>
              <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-200 md:text-base">Em vez de bolinhas apertadas e textos escondidos, este painel trabalha em camadas: visão geral, relação entre assuntos, conteúdo completo, pegadinha e recuperação ativa.</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-cyan-100">Missões</p>
                <p className="mt-2 text-3xl font-black">{missionCount}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-cyan-100">Blocos</p>
                <p className="mt-2 text-3xl font-black">{sectionCount}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-cyan-100">Itens</p>
                <p className="mt-2 text-3xl font-black">{fullTextCount}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-[2rem] border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setMode('CAMADAS')} className={mode === 'CAMADAS' ? 'inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2 text-sm font-black text-white' : 'inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-black text-slate-600 hover:bg-slate-50'}>
              <Layers3 className="h-4 w-4" /> Camadas de estudo
            </button>
            <button onClick={() => setMode('RELACOES')} className={mode === 'RELACOES' ? 'inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2 text-sm font-black text-white' : 'inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-black text-slate-600 hover:bg-slate-50'}>
              <Network className="h-4 w-4" /> Relações
            </button>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar no mapa..."
                className="w-full rounded-2xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm font-semibold text-slate-700 outline-none focus:border-blue-400 sm:w-72"
              />
            </div>
            <button onClick={expandAll} className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-black text-slate-600 hover:bg-slate-50">Expandir tudo</button>
            <button onClick={collapseAll} className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-black text-slate-600 hover:bg-slate-50">Recolher</button>
          </div>
        </div>
      </section>

      {mode === 'RELACOES' ? (
        <RelationshipBoard nodes={filteredNodes.length ? filteredNodes : nodes} edges={edges} />
      ) : (
        <section className="grid gap-5">
          {filteredNodes.map((node, index) => (
            <NodeCard key={node.id} node={node} index={index} expanded={expandedIds.has(node.id)} onToggle={() => toggle(node.id)} />
          ))}
          {filteredNodes.length === 0 && (
            <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm font-bold text-slate-500">
              Nada encontrado para "{cleanText(query)}". Tente buscar por RGPS, segurado, benefício, carência, BPC ou outro termo da missão.
            </div>
          )}
        </section>
      )}

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-blue-100 bg-blue-50 p-5">
          <BookOpen className="h-6 w-6 text-blue-700" />
          <h3 className="mt-3 text-lg font-black text-slate-950">Leia por camada</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">Primeiro o resumo, depois o conteúdo completo, por fim a pegadinha.</p>
        </div>
        <div className="rounded-3xl border border-amber-100 bg-amber-50 p-5">
          <ShieldAlert className="h-6 w-6 text-amber-700" />
          <h3 className="mt-3 text-lg font-black text-slate-950">Marque a armadilha</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">Se a alternativa mistura serviço, benefício e equipamento, pare e classifique.</p>
        </div>
        <div className="rounded-3xl border border-emerald-100 bg-emerald-50 p-5">
          <Brain className="h-6 w-6 text-emerald-700" />
          <h3 className="mt-3 text-lg font-black text-slate-950">Feche com pergunta ativa</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">Explique o bloco sem olhar. Se travar, esse ponto vira revisão espaçada.</p>
        </div>
      </section>
    </div>
  );
}
