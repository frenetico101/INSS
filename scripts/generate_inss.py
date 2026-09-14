"""Gera conteúdo determinístico a partir de núcleos autorais revisáveis.
Não consulta IA, não extrai provas e não requer chave ou rede.
"""
import sys,json,hashlib,random,collections,csv
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts/authoring'))
import knowledge,specific_extra,general_law,language_it,logic,coverage_extra
from sources import SOURCES,CATEGORIES
from apply_cebraspe_frequency_filter import apply_frequency_filter
RAW_ITEMS=knowledge.ITEMS
ITEMS,FREQUENCY_FILTER_LOG=apply_frequency_filter(RAW_ITEMS)
OUT=ROOT/'src/data'
DOCS=ROOT/'docs'
DOCS.mkdir(exist_ok=True)
dump_filter_log_path=DOCS/'cebraspe-frequency-filter-log.json'
def dump(path,value):
    path.write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
dump(dump_filter_log_path,FREQUENCY_FILTER_LOG)
def export(path,name,value,typ=''):
    path.write_text('export const '+name+((': '+typ) if typ else '')+' = '+json.dumps(value,ensure_ascii=False,indent=2)+';\n',encoding='utf8')
def ident(item):
    return 'inss-'+hashlib.sha256((item['category']+'|'+item['topic']+'|'+item['case']).encode()).hexdigest()[:12]
def sources_for(i):
    codes=[i['source']]
    for label,code in [('CTN','CTN'),('8.987','L8987'),('4.717','L4717'),('NR-17','NR17'),('NR17','NR17')]:
        if label in i['anchor']: codes.append(code)
    if i['source']=='DEFESO': codes.append('L10779')
    if i['source']=='IN128': codes.extend(['RPS','IN2026'])
    if i['source']=='PORTUGUES' and ('Manual' in i['anchor'] or 'oficial' in i['topic'].lower()): codes.append('MANUAL')
    if i['source']=='MS': codes.append('EDGE')
    if i['source']=='L8213': codes.extend(['RPS','EC103'])
    return list(dict.fromkeys(codes))

questions=[]
for i in ITEMS:
    base=ident(i)
    assert len(set([i['correct']]+i['wrong']))==5,base
    for boardno,board in enumerate(['CEBRASPE','FCC','FGV']):
        rng=random.Random(base+board)
        explanation=i['correct']+' '+i['note']+' Fundamento: '+i['anchor']+'.'
        if board=='CEBRASPE':
            truth=rng.choice([True,False])
            statement=i['correct'] if truth else rng.choice(i['wrong'])
            text=i['case']+'\n\nJulgue o item a seguir.\n'+statement
            answer=truth; options=None; blueprint='contextual-direct'
            explanation=('CERTO. ' if truth else 'ERRADO. ')+explanation
        elif board=='FCC':
            text=i['case']+'\n\nConsiderando a situação apresentada, está correto o que se afirma em:'
            options=[i['correct']]+i['wrong'];rng.shuffle(options)
            answer=i['correct'];blueprint='case-review'
        else:
            pattern=rng.randrange(3)
            if pattern==0:
                text=i['case']+'\n\nÀ luz dos dados do enunciado, assinale a afirmativa correta.'
                options=[i['correct']]+i['wrong'];rng.shuffle(options)
                answer=i['correct'];blueprint='case-review'
            else:
                claims=[(i['correct'],True)]+[(w,False) for w in rng.sample(i['wrong'],2)]
                rng.shuffle(claims)
                if pattern==1:
                    text=i['case']+'\n\nAnalise as afirmativas:\n'+'\n'.join(f'{label}. {c[0]}' for label,c in zip(['I','II','III'],claims))+'\n\nEstá correto o que se afirma em:'
                    answer=['I, apenas.','II, apenas.','III, apenas.'][next(n for n,c in enumerate(claims) if c[1])]
                    options=['I, apenas.','II, apenas.','III, apenas.','I e II, apenas.','II e III, apenas.']
                else:
                    text=i['case']+'\n\nAvalie as afirmações como verdadeiras (V) ou falsas (F).\n'+'\n'.join('( ) '+c[0] for c in claims)+'\n\nAs afirmações são, respectivamente:'
                    answer=' – '.join('V' if c[1] else 'F' for c in claims)+'.'
                    possible=[' – '.join(t)+'.' for t in __import__('itertools').product(['V','F'],repeat=3)]
                    options=[answer]+rng.sample([x for x in possible if x!=answer],4)
                rng.shuffle(options);blueprint='multi-statement'
                explanation='Sequência: '+'; '.join(f'{n+1}: '+('verdadeira' if c[1] else 'falsa') for n,c in enumerate(claims))+'. '+explanation
        urls=[SOURCES[s]['url'] for s in sources_for(i)]
        q=dict(id=int(hashlib.sha256((base+board).encode()).hexdigest()[:12],16),baseId=base,topicId=base,category=i['category'],text=text,
          type='CERTO_ERRADO' if board=='CEBRASPE' else 'MULTIPLA_ESCOLHA',answer=answer,
          explanation=explanation,source=f'Autoral • modelo {board} • INSS • 2026',banca=board,tema=i['topic'],artigo=i['anchor'],
          difficulty=('DIFÍCIL' if any(t in i['topic'].lower() for t in ['pedágio','média','sucessivos','três conjuntos','acumulação','transição','pontos em','pensão: cálculo']) else 'FÁCIL' if i['source'] in ['HISTORIA','D1171'] else 'MÉDIO'),pitfall=i['note'],tags=[i['topic'],i['category'],i['source']],officialSources=urls,
          canonicalAnswer=i['correct'],comentarioAvancado=dict(simples=i['correct'],tecnico=i['note']+' Base: '+i['anchor'],pegadinha='Compare as condições do enunciado com a regra; uma exceção muda o gabarito.',dicaProva='No Cebraspe, erro reduz a nota líquida.' if board=='CEBRASPE' else 'Elimine alternativas incompatíveis com as condições do caso.'),
          qualityMeta=dict(itemUid=base+'-'+board,originId=base,blueprint=blueprint,cognitiveLevel='compreensão e aplicação',group=i['source'],difficultyBasis='Estimativa editorial não psicométrica; sem calibração empírica.',verifiedAt='2026-09-09',legalCutoff='2026-09-09',officialQuestion=False,authorship='autoral-inédita'))
        if options:q['options']=options
        questions.append(q)
dump(OUT/'inssQuestionBank.json',questions)
(OUT/'inssQuestionBank.ts').write_text("import bank from './inssQuestionBank.json';\nimport type { Question } from './questions';\nexport const INSS_QUESTIONS = bank as Question[];\n")
dump(OUT/'inssSources.json',list(SOURCES.values()))
dump(DOCS/'fontes.json',list(SOURCES.values()))

simulations=[]
allocations={'CEBRASPE':[14,6,10,10,5,5],'FCC':[8,2,3,3,2,2],'FGV':[10,3,5,6,3,3]}
for board in allocations:
    for number in range(1,5):
        rng=random.Random('inss-sim'+board+str(number))
        selected=[]
        for cat,n in zip(list(CATEGORIES)[:-1],allocations[board]):
            selected.extend(rng.sample([q['id'] for q in questions if q['banca']==board and q['category']==cat],n))
        general=len(selected);specific=70 if board=='CEBRASPE' else 40
        selected.extend(rng.sample([q['id'] for q in questions if q['banca']==board and q['category']=='PREVIDENCIARIO'],specific))
        simulations.append(dict(id=board.lower()+'-'+str(number),number=number,title=f'{board} • Simulado {number:02d}',subtitle=('Matriz histórica INSS 2022' if board=='CEBRASPE' else 'Composição pedagógica para treino'),banca=board,questionIds=selected,generalCount=general,specificCount=specific,durationMinutes=210 if board!='FCC' else 240,correctScore=1,wrongScore=-1 if board=='CEBRASPE' else 0,historicalMatrix=board=='CEBRASPE'))
meta="""export type Board = 'CEBRASPE' | 'FCC' | 'FGV';
export interface InssSimulation { id:string;number:number;title:string;subtitle:string;banca:Board;questionIds:number[];generalCount:number;specificCount:number;durationMinutes:number;correctScore:number;wrongScore:number;historicalMatrix:boolean; }
export const INSS_QUESTION_BANK_VERSION = 'inss-tss-v1-2026-09-09';
"""
method=dict(researchVerifiedAt='2026-09-09',legalCutoff='2026-09-09',officialExamDate=None,isOfficialQuestionBank=False,baseQuestions=len(ITEMS),totalVersions=len(questions),boardStatus='Hipóteses de preparação; banca futura não confirmada.',matrix=dict(simulations=12,questionsPerSimulation=None,generalQuestions=None,specificQuestions=None,optionsPerQuestion=5))
meta+='export const INSS_QUESTION_BANK_METHODOLOGY = '+json.dumps(method,ensure_ascii=False)+' as const;\n'
meta+='export const INSS_SIMULATIONS: InssSimulation[] = '+json.dumps(simulations,ensure_ascii=False,indent=2)+';\n'
(OUT/'inssSimulationsMeta.ts').write_text(meta)

# Um tópico de revisão corresponde a um núcleo, com exemplo, regra e fonte.
modules=[];content=[]
for cat,(name,share) in CATEGORIES.items():
    items=[i for i in ITEMS if i['category']==cat]
    topics=[]
    for i in items:
        topics.append(dict(id=ident(i),title=i['topic'],objective=i['correct'],incidence='MÉDIA',estimatedMinutes=8,
          essentials=[i['correct'],i['note']],distinctions=[i['note']],questionPatterns=['Julgar uma afirmação (Cebraspe)','Selecionar uma alternativa (FCC)','Resolver caso ou sequência de afirmações (FGV)'],anchors=[i['anchor']],keywords=[i['topic'],i['source']],
          lessonBlocks=[dict(title='Regra e aplicação',explanation=i['note'],points=[i['correct']])],
          legalNotes=[dict(label=i['anchor'],rule=i['correct'],trap=i['note'],status='REFERÊNCIA',url=SOURCES[sources_for(i)[-1]]['url'])],
          caseStudy=dict(scenario=i['case'],decision=i['correct'],reasoning=[i['note']]),
          flashcards=[dict(front=i['case'],back=i['correct']+' '+i['note'])],
          checklist=['Explicar a regra sem consulta.','Resolver a versão de uma banca e comparar as outras.','Conferir o fundamento e revisar eventuais erros.'],sourceIds=sources_for(i)))
    modules.append(dict(id=cat,shortName=name,name=name,block='ESPECÍFICOS' if cat=='PREVIDENCIARIO' else 'GERAIS',priority='MÁXIMA' if cat=='PREVIDENCIARIO' else 'ALTA',cycleShare=share,categoryIds=[cat],materials=1,pages=0,summary='Resumos e questões alinhados ao programa de 2022, com atualização normativa indicada nas fontes. Prioridade editorial de estudo, sem previsão de frequência.',syllabusItems=list(dict.fromkeys(i['topic'] for i in items)),materialCatalog=[dict(id=cat+'-resumo',title='Caderno digital de revisão',pages=0,kind='AULA COMPLETA',scope='Resumos autorais, casos, fontes e cartões de revisão.')],topics=topics))
    content.append(dict(id=cat,name=name,topics=[dict(title=i['topic'],content=[dict(text=i['correct'],moreInfo=i['note']+' Fundamento: '+i['anchor'])]) for i in items]))
dump(OUT/'inssStudyModules.json',modules)
guide=OUT/'inssStudyGuide.ts'
types=guide.read_text().split('type StudyTopicSeed')[0].split('import modules from')[0].rstrip()
guide.write_text(types+"\nimport modules from './inssStudyModules.json';\nexport const INSS_STUDY_MODULES = modules as StudyModule[];\n"+
"export const INSS_LEGISLATIVE_CUTOFF = { date:'09/09/2026',editalItem:'Programa de referência: edital de 2022',excluded:'O próximo edital poderá alterar o programa e a data de corte.',rule:'Data de revisão deste material; não é corte de um edital futuro.' };\n"+
f"export const INSS_STUDY_SOURCE_TOTALS = {{pages:0,pdfs:0,sources:{len(SOURCES)}}};\n"+
"export const getStudyModule = (id:string) => INSS_STUDY_MODULES.find(m=>m.id===id) ?? INSS_STUDY_MODULES[0];\nexport const getStudyMaterial = (m:StudyModule,id:string) => m.materialCatalog.find(x=>x.id===id) ?? m.materialCatalog[0];\nexport const INSS_STUDY_TOPIC_TOTAL = INSS_STUDY_MODULES.reduce((s,m)=>s+m.topics.length,0);\nexport const INSS_STUDY_MICROTHEME_TOTAL = INSS_STUDY_TOPIC_TOTAL;\n")
dump(OUT/'inssStudyContent.json',content)
(OUT/'studyContent.ts').write_text("export interface ContentItem {text:string;moreInfo?:string;}\nexport interface StudyTopic {title:string;content:ContentItem[];}\nexport interface StudyCategory {id:string;name:string;topics:StudyTopic[];}\nexport { INSS_CORE_STUDY_CONTENT as STUDY_CONTENT } from './inssStudyContent';\n")
(OUT/'inssStudyContent.ts').write_text("import data from './inssStudyContent.json';\nimport type { StudyCategory } from './studyContent';\nexport const INSS_CORE_STUDY_CONTENT = data as StudyCategory[];\n")
with (DOCS/'matriz-conteudo.csv').open('w',encoding='utf-8-sig',newline='') as f:
    writer=csv.writer(f);writer.writerow(['Núcleo','Disciplina','Tópico','Fundamento','Fontes','Versões'])
    for i in ITEMS:writer.writerow([ident(i),CATEGORIES[i['category']][0],i['topic'],i['anchor'],' ; '.join(SOURCES[s]['url'] for s in sources_for(i)),3])
dump(DOCS/'banco-questoes.json',questions)
dump(DOCS/'simulados.json',simulations)
print(json.dumps(dict(bases=len(ITEMS),versions=len(questions),simulations=len(simulations),categories=collections.Counter(i['category'] for i in ITEMS)),ensure_ascii=False,indent=2))

# Catálogo compartilhado com a API; os arquivos gerados não contêm credenciais.
dump(ROOT/'api/inss_catalog.json', dict(subjects={k:v[0] for k,v in CATEGORIES.items()},structure={v[0]:[i['topic'] for i in ITEMS if i['category']==k] for k,v in CATEGORIES.items()},sourceGuides={k:list(dict.fromkeys(i['anchor'] for i in ITEMS if i['category']==k)) for k in CATEGORIES}))
