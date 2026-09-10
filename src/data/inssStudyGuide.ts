export type StudyPriority = 'MÁXIMA' | 'ALTA' | 'MÉDIA';
export type StudyIncidence = 'MUITO ALTA' | 'ALTA' | 'MÉDIA';
export type StudyMaterialKind = 'AULA COMPLETA' | 'PDF SINTÉTICO' | 'SIMULADO';

export type StudyMaterial = {
  id: string;
  title: string;
  pages: number;
  kind: StudyMaterialKind;
  scope: string;
};

export type StudyLessonBlock = {
  title: string;
  explanation: string;
  points: string[];
};

export type StudyLegalNote = {
  label: string;
  rule: string;
  trap: string;
  status: 'COBRÁVEL' | 'CORTE LEGAL' | 'REFERÊNCIA';
  url?: string;
};

export type StudyCase = {
  scenario: string;
  decision: string;
  reasoning: string[];
};

export type StudyFlashcard = { front: string; back: string };

export type StudyTopic = {
  id: string;
  title: string;
  objective: string;
  incidence: StudyIncidence;
  estimatedMinutes: number;
  essentials: string[];
  distinctions: string[];
  questionPatterns: string[];
  anchors: string[];
  keywords: string[];
  lessonBlocks: StudyLessonBlock[];
  legalNotes: StudyLegalNote[];
  caseStudy: StudyCase;
  flashcards: StudyFlashcard[];
  checklist: string[];
  sourceIds: string[];
};

export type StudyModule = {
  id: string;
  shortName: string;
  name: string;
  block: 'GERAIS' | 'ESPECÍFICOS' | 'MÉTODO';
  priority: StudyPriority;
  cycleShare: number;
  categoryIds: string[];
  materials: number;
  pages: number;
  summary: string;
  syllabusItems: string[];
  materialCatalog: StudyMaterial[];
  topics: StudyTopic[];
};
import modules from './inssStudyModules.json';
export const INSS_STUDY_MODULES = modules as StudyModule[];
export const INSS_LEGISLATIVE_CUTOFF = { date:'09/09/2026',editalItem:'Programa de referência: edital de 2022',excluded:'O próximo edital poderá alterar o programa e a data de corte.',rule:'Data de revisão deste material; não é corte de um edital futuro.' };
export const INSS_STUDY_SOURCE_TOTALS = {pages:0,pdfs:0,sources:45};
export const getStudyModule = (id:string) => INSS_STUDY_MODULES.find(m=>m.id===id) ?? INSS_STUDY_MODULES[0];
export const getStudyMaterial = (m:StudyModule,id:string) => m.materialCatalog.find(x=>x.id===id) ?? m.materialCatalog[0];
export const INSS_STUDY_TOPIC_TOTAL = INSS_STUDY_MODULES.reduce((s,m)=>s+m.topics.length,0);
export const INSS_STUDY_MICROTHEME_TOTAL = INSS_STUDY_TOPIC_TOTAL;
