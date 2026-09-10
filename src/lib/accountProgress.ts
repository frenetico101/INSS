const API_ENDPOINT='/api/cloud';
export type StudyMastery='NOVO'|'REVISAR'|'DOMINADO';
export interface AccountProgressData {
  version:number;contestId:'INSS_TSS';stats:unknown|null;errorNotebook:unknown[];answerHistory:unknown[];
  schedule:unknown[];plannerEvents:unknown[];studyMastery:Record<string,StudyMastery>;studyNotes:Record<string,string>;dailyReviewDismissedDate:string|null;
}
const record=(v:unknown):v is Record<string,unknown>=>typeof v==='object' && v!==null && !Array.isArray(v);
export const createEmptyAccountProgress=():AccountProgressData=>({version:4,contestId:'INSS_TSS',stats:null,errorNotebook:[],answerHistory:[],schedule:[],plannerEvents:[],studyMastery:{},studyNotes:{},dailyReviewDismissedDate:null});
export function normalizeAccountProgress(value:unknown):AccountProgressData {
  if(!record(value) || value.contestId!=='INSS_TSS')return createEmptyAccountProgress();
  return {...createEmptyAccountProgress(),stats:record(value.stats)?value.stats:null,
    errorNotebook:Array.isArray(value.errorNotebook)?value.errorNotebook:[],answerHistory:Array.isArray(value.answerHistory)?value.answerHistory:[],
    schedule:Array.isArray(value.schedule)?value.schedule:[],plannerEvents:Array.isArray(value.plannerEvents)?value.plannerEvents:[],
    studyMastery:record(value.studyMastery)?Object.fromEntries(Object.entries(value.studyMastery).filter((e):e is [string,StudyMastery]=>['NOVO','REVISAR','DOMINADO'].includes(String(e[1])))):{},
    studyNotes:record(value.studyNotes)?Object.fromEntries(Object.entries(value.studyNotes).filter((e):e is [string,string]=>typeof e[1]==='string')):{},
    dailyReviewDismissedDate:typeof value.dailyReviewDismissedDate==='string'?value.dailyReviewDismissedDate:null};
}
async function parseResponse(response:Response){
 const payload=await response.json().catch(()=>({}));
 if(!response.ok || !payload.success)throw new Error(payload.error || 'Não foi possível sincronizar o progresso.');
 return payload;
}
export async function saveAccountProgress(token:string,progress:AccountProgressData,keepalive=false){
 const normalized=normalizeAccountProgress(progress);
 const payload=await parseResponse(await fetch(API_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:JSON.stringify({action:'salvar_progresso',progress:normalized}),cache:'no-store',keepalive}));
 return normalizeAccountProgress(payload.progress ?? normalized);
}
export async function loadAccountProgress(token:string){
 const payload=await parseResponse(await fetch(`${API_ENDPOINT}?action=progresso`,{headers:{Authorization:`Bearer ${token}`},cache:'no-store'}));
 return payload.exists?normalizeAccountProgress(payload.progress):createEmptyAccountProgress();
}
