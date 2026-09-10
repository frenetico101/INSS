import type { Question } from '../data/questions';
export type RecordedAnswer = {id:number;correct:boolean;userChoice?:boolean|string} | undefined;

export function scoreAnswers(questions:Question[],answers:RecordedAnswer[]) {
  const byId=new Map(questions.map(q=>[q.id,q]));
  const seen=new Set<number>();
  const result={total:0,general:0,specific:0,correct:0,wrong:0,blank:questions.length};
  for(const answer of answers){
    if(!answer || seen.has(answer.id)) continue;
    const question=byId.get(answer.id);if(!question)continue;
    seen.add(answer.id);result.blank--;
    const correct=answer.userChoice===undefined ? answer.correct : answer.userChoice===question.answer;
    const points=correct ? 1 : question.banca==='CEBRASPE' ? -1 : 0;
    result.total+=points;
    result[question.category==='PREVIDENCIARIO' ? 'specific':'general']+=points;
    result[correct ? 'correct':'wrong']++;
  }
  return result;
}

export function summarizeExam(questions:Question[],answers:RecordedAnswer[],historicalMatrix=false){
  const score=scoreAnswers(questions,answers);
  if(historicalMatrix && questions.length===120){
    const minimum=score.general>=10 && score.specific>=21 && score.total>=36;
    return `${minimum ? 'Atingiu' : 'Não atingiu'} os mínimos objetivos de referência de 2022: 10 em gerais, 21 em específicos e 36 no total. Atingir mínimos não garante classificação. Regra: +1 acerto, −1 erro, 0 em branco.`;
  }
  return 'Treino pedagógico: +1 por acerto e 0 por erro ou item em branco. Composição, duração e nota de corte de um futuro edital não estão confirmadas.';
}
