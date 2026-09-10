import assert from 'node:assert/strict';
import {initializeQuestionBank,QUESTIONS,QUESTION_BANK_REPORT} from '../data/questions';
import {INSS_SIMULATIONS,INSS_QUESTION_BANK_METHODOLOGY as METHOD} from '../data/inssSimulationsMeta';
import {scoreAnswers,summarizeExam} from '../lib/examScoring';
import {createEmptyAccountProgress,normalizeAccountProgress} from '../lib/accountProgress';
await initializeQuestionBank();
assert.equal(QUESTIONS.length,METHOD.totalVersions);
assert.equal(new Set(QUESTIONS.map(q=>q.id)).size,QUESTIONS.length);
assert.equal(new Set(QUESTIONS.map(q=>q.text)).size,QUESTIONS.length);
assert.equal(QUESTION_BANK_REPORT.removedDuplicateQuestions,0);
assert.equal(QUESTION_BANK_REPORT.invalidMultipleChoiceCount,0);
assert.equal(QUESTION_BANK_REPORT.allVariantsHaveBoard,true);
const bases=new Map<string,typeof QUESTIONS>();
const distributions:Record<string,Record<string,number>>={CEBRASPE:{},FCC:{},FGV:{}};
for(const q of QUESTIONS){
 assert.ok(q.baseId);const group=bases.get(q.baseId)??[];group.push(q);bases.set(q.baseId,group);
 assert.ok(q.explanation && q.explanation.length>50);
 assert.ok(q.officialSources?.length && q.officialSources.every(u=>u.startsWith('https://')));
 assert.equal(q.qualityMeta?.officialQuestion,false);
 assert.equal(q.qualityMeta?.originId,q.baseId);
 assert.equal(q.qualityMeta?.verifiedAt,'2026-09-09');
 let letter:string;
 if(q.banca==='CEBRASPE') {assert.equal(q.type,'CERTO_ERRADO');assert.equal(typeof q.answer,'boolean');assert.equal(q.options,undefined);letter=q.answer?'C':'E';}
 else {assert.equal(q.type,'MULTIPLA_ESCOLHA');assert.equal(q.options?.length,5);assert.equal(new Set(q.options).size,5);assert.ok(q.options?.includes(String(q.answer)));letter=String.fromCharCode(65+q.options!.indexOf(String(q.answer)));}
 const d=distributions[q.banca!];d[letter]=(d[letter]??0)+1;
}
assert.equal(bases.size,METHOD.baseQuestions);
for(const group of bases.values()){
 assert.equal(group.length,3);assert.equal(new Set(group.map(q=>q.banca)).size,3);
 assert.equal(new Set(group.map(q=>q.canonicalAnswer)).size,1);
 assert.equal(new Set(group.map(q=>q.topicId)).size,1);
}
const byId=new Map(QUESTIONS.map(q=>[q.id,q]));
for(const sim of INSS_SIMULATIONS){
 const qs=sim.questionIds.map(id=>byId.get(id)!);
 assert.ok(qs.every(Boolean));assert.equal(qs.length,sim.generalCount+sim.specificCount);
 assert.equal(new Set(qs.map(q=>q.baseId)).size,qs.length);
 assert.ok(qs.every(q=>q.banca===sim.banca));
 assert.ok(qs.slice(0,sim.generalCount).every(q=>q.category!=='PREVIDENCIARIO'));
 assert.ok(qs.slice(sim.generalCount).every(q=>q.category==='PREVIDENCIARIO'));
 const allRight=qs.map(q=>({id:q.id,correct:true,userChoice:q.answer}));
 assert.equal(scoreAnswers(qs,allRight).total,qs.length);
 assert.equal(scoreAnswers(qs,[]).blank,qs.length);
 const wrong=qs.map(q=>({id:q.id,correct:false,userChoice:q.type==='CERTO_ERRADO'?!q.answer:q.options!.find(o=>o!==q.answer)!}));
 assert.equal(scoreAnswers(qs,wrong).total,sim.banca==='CEBRASPE'?-qs.length:0);
 assert.equal(scoreAnswers(qs,[...allRight,allRight[0]]).total,qs.length,'Respostas repetidas não podem pontuar duas vezes.');
 if(sim.historicalMatrix)assert.match(summarizeExam(qs,allRight,true),/^Atingiu/);
}
const falseItem=QUESTIONS.find(q=>q.answer===false)!;
assert.equal(scoreAnswers([falseItem],[{id:falseItem.id,correct:true,userChoice:false}]).total,1,'Resposta false é válida.');
const empty=createEmptyAccountProgress();
assert.deepEqual(normalizeAccountProgress({version:3,stats:{totalAttempted:999}}),empty,'Progresso de outro concurso não pode contaminar o INSS.');
assert.equal((normalizeAccountProgress({...empty,stats:{totalAttempted:7}}).stats as any).totalAttempted,7);
console.log(JSON.stringify({questions:QUESTIONS.length,bases:bases.size,simulations:INSS_SIMULATIONS.length,answerDistributions:distributions,checks:'IDs, trios, formatos, fontes, simulados, notas, brancos e isolamento de progresso: OK'},null,2));
