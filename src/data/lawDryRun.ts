export type LawPriority = 'ALTÍSSIMA'|'ALTA'|'MÉDIA';
export interface LawDryRunItem {id:string;axis:string;title:string;sourceName:string;officialUrl:string;priority:LawPriority;whyItMatters:string;mustKnow:string[];articleFocus:{label:string;article:string;studyCommand:string;bankTrap:string;activeRecall:string}[];confusionPairs:string[];studyUse:string;}
export const LAW_DRY_RUN:LawDryRunItem[] = [
  {
    "id": "CF",
    "axis": "Previdenciário",
    "title": "Constituição Federal de 1988",
    "sourceName": "Constituição Federal de 1988",
    "officialUrl": "https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm",
    "priority": "ALTÍSSIMA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "A seguridade reúne saúde, previdência e assistência social.",
      "Cobertura se refere às contingências e atendimento às pessoas protegidas.",
      "A Constituição prevê uniformidade e equivalência dos benefícios e serviços urbanos e rurais.",
      "A seletividade e a distributividade orientam a escolha das prestações e sua distribuição."
    ],
    "articleFocus": [
      {
        "label": "Seguridade: estrutura",
        "article": "CF, arts. 194, 196, 201 e 203",
        "studyCommand": "Saúde é direito de todos; previdência tem caráter contributivo; assistência atende a quem dela necessita. A expressão seguridade abrange os três ramos.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma campanha confunde os três ramos da proteção social brasileira."
      },
      {
        "label": "Universalidade",
        "article": "CF, art. 194, parágrafo único, I",
        "studyCommand": "A universalidade orienta a proteção das contingências e dos destinatários, mas não dispensa requisitos próprios dos benefícios previdenciários.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma servidora distingue os riscos protegidos das pessoas alcançadas pelo sistema."
      },
      {
        "label": "Uniformidade urbana e rural",
        "article": "CF, art. 194, parágrafo único, II",
        "studyCommand": "Equivalência de proteção não significa identidade absoluta de requisitos. A própria Constituição admite idades diferenciadas na aposentadoria rural.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma orientação afirma que trabalhadores rurais não podem receber proteção equivalente à dos urbanos."
      },
      {
        "label": "Seletividade e distributividade",
        "article": "CF, art. 194, parágrafo único, III",
        "studyCommand": "A seleção das prestações e a distribuição protetiva ocorrem dentro da Constituição e das leis; não constituem autorização para discricionariedade pessoal na concessão.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "O orçamento deve financiar prestações legalmente definidas, priorizando necessidades sociais."
      },
      {
        "label": "Irredutibilidade",
        "article": "CF, arts. 194, IV, e 201, § 4º",
        "studyCommand": "Distinga garantia de valor nominal, preservação do poder aquisitivo e paridade. O índice dos benefícios acima do piso não precisa coincidir com o reajuste do salário mínimo.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um benefício do RGPS está sendo reajustado e a equipe discute a proteção de seu valor."
      },
      {
        "label": "Equidade no custeio",
        "article": "CF, art. 194, parágrafo único, V",
        "studyCommand": "Equidade não equivale a igualdade aritmética. Capacidade contributiva e critérios constitucionais de diferenciação devem ser observados.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Duas atividades econômicas possuem características distintas e a lei define contribuições diferentes."
      },
      {
        "label": "Diversidade de financiamento",
        "article": "CF, art. 194, parágrafo único, VI",
        "studyCommand": "O financiamento envolve diferentes bases e toda a sociedade. O modelo não é uma poupança formada exclusivamente pelo desconto do trabalhador.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma proposta pretende sustentar a seguridade exclusivamente com descontos dos empregados."
      },
      {
        "label": "Gestão quadripartite",
        "article": "CF, art. 194, parágrafo único, VII",
        "studyCommand": "A gestão quadripartite reúne trabalhadores, empregadores, aposentados e governo. Trata-se da administração democrática e descentralizada.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um colegiado da seguridade foi composto por governo, trabalhadores e empregadores, sem aposentados."
      },
      {
        "label": "Financiamento solidário",
        "article": "CF, art. 195, caput",
        "studyCommand": "O financiamento constitucional combina orçamentos públicos e contribuições sociais. O direito à saúde e à assistência não pressupõe pagamento individual anterior.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um cidadão sustenta que apenas pessoas já filiadas à previdência podem custear a seguridade."
      },
      {
        "label": "Anterioridade nonagesimal",
        "article": "CF, art. 195, § 6º",
        "studyCommand": "Para as contribuições do art. 195, aplica-se a noventena, não a anterioridade anual. Verifique se há instituição ou modificação sujeita à garantia.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma lei institui contribuição para a seguridade e pretende cobrá-la no dia seguinte à publicação."
      },
      {
        "label": "Contrapartida",
        "article": "CF, art. 195, § 5º",
        "studyCommand": "A regra alcança benefício ou serviço da seguridade. A fonte total deve acompanhar a criação, majoração ou extensão.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um projeto amplia um benefício sem indicar sua fonte integral de custeio."
      },
      {
        "label": "Regime Geral",
        "article": "CF, art. 201, caput",
        "studyCommand": "O caráter contributivo não transforma a filiação obrigatória em escolha. Equilíbrio financeiro e atuarial são comandos constitucionais.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa inicia atividade remunerada abrangida pelo Regime Geral de Previdência Social."
      },
      {
        "label": "Previdência complementar",
        "article": "CF, art. 202",
        "studyCommand": "A proteção complementar não afasta a filiação obrigatória ao regime básico. Sua organização se baseia na constituição de reservas.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma trabalhadora já vinculada ao RGPS considera contratar proteção previdenciária complementar."
      },
      {
        "label": "Servidor em cargo exclusivamente comissionado",
        "article": "CF, art. 40, § 13",
        "studyCommand": "Cargo exclusivamente em comissão, vínculo temporário e emprego público seguem a regra do art. 40, § 13. Cargo efetivo exige análise própria.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma autarquia nomeia pessoa sem cargo efetivo para ocupar exclusivamente cargo em comissão."
      },
      {
        "label": "Contagem recíproca constitucional",
        "article": "CF, art. 201, § 9º",
        "studyCommand": "A garantia permite aproveitar tempo entre regimes dentro das regras de certificação e compensação. Não autoriza contagem dupla do mesmo período.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa contribuiu ao RGPS e depois ingressou em cargo efetivo protegido por RPPS."
      },
      {
        "label": "Inviolabilidade de domicílio",
        "article": "CF, art. 5º, XI",
        "studyCommand": "Flagrante delito, desastre e prestação de socorro são outras exceções. A restrição ao dia se liga ao ingresso por determinação judicial.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Sem consentimento do morador, agentes pretendem entrar em residência apenas por ordem judicial."
      },
      {
        "label": "Direito de reunião",
        "article": "CF, art. 5º, XVI",
        "studyCommand": "Aviso e autorização são conceitos diferentes. A liberdade de reunião é assegurada sob as condições constitucionais.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um grupo planeja reunião pacífica, sem armas, em local aberto ao público."
      },
      {
        "label": "Liberdade associativa",
        "article": "CF, art. 5º, XX",
        "studyCommand": "A liberdade protege ingresso e desligamento. Não confunda liberdade associativa com deveres decorrentes de relações jurídicas específicas.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma entidade tenta obrigar trabalhador a permanecer associado."
      },
      {
        "label": "Dissolução de associação",
        "article": "CF, art. 5º, XIX",
        "studyCommand": "A suspensão de atividades depende de decisão judicial; para dissolução compulsória, exige-se também trânsito em julgado. A distinção costuma ser cobrada.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "O poder público pretende dissolver compulsoriamente associação regularmente constituída."
      },
      {
        "label": "Acesso à informação",
        "article": "CF, art. 5º, XXXIII",
        "studyCommand": "A regra de transparência deve ser conciliada com exceções constitucionais e legais. A classificação não é autorização para sigilo arbitrário.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um cidadão solicita informação de interesse particular a órgão público."
      },
      {
        "label": "Direito de petição",
        "article": "CF, art. 5º, XXXIV",
        "studyCommand": "A Constituição também assegura certidões para defesa de direitos e esclarecimento de situações de interesse pessoal, nos termos do dispositivo.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa quer peticionar contra ilegalidade perante órgão público."
      },
      {
        "label": "Habeas corpus",
        "article": "CF, art. 5º, LXVIII",
        "studyCommand": "Habeas corpus protege locomoção contra ilegalidade ou abuso. Habeas data tutela conhecimento ou retificação de dados pessoais em registros previstos.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa sofre ameaça ilegal à liberdade de locomoção."
      },
      {
        "label": "Habeas data",
        "article": "CF, art. 5º, LXXII",
        "studyCommand": "A proteção é relativa à própria pessoa e aos registros abrangidos. A via processual tem requisitos próprios que não são afastados pelo nome do direito.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um interessado busca conhecer ou retificar dados pessoais em registro governamental nas condições do remédio constitucional."
      },
      {
        "label": "Mandado de segurança",
        "article": "CF, art. 5º, LXIX",
        "studyCommand": "A liquidez e certeza dizem respeito à demonstração do direito na via adequada. O instrumento tem caráter residual em relação aos dois remédios mencionados.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Há violação de direito líquido e certo por autoridade pública, sem cabimento de habeas corpus ou habeas data."
      },
      {
        "label": "Mandado de injunção",
        "article": "CF, art. 5º, LXXI",
        "studyCommand": "O remédio enfrenta omissão que inviabilize exercício dos direitos e prerrogativas constitucionalmente previstos no dispositivo.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "A falta de norma regulamentadora inviabiliza exercício de liberdade constitucional."
      },
      {
        "label": "Ação popular",
        "article": "CF, art. 5º, LXXIII",
        "studyCommand": "A legitimidade constitucional é do cidadão. O objeto alcança patrimônio público, moralidade, meio ambiente e patrimônio histórico e cultural.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um cidadão pretende anular ato lesivo à moralidade administrativa."
      },
      {
        "label": "Devido processo",
        "article": "CF, art. 5º, LIV e LV",
        "studyCommand": "As garantias alcançam litigantes em processos judiciais e administrativos e acusados em geral, sem transformar todo procedimento em processo penal.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um processo administrativo pode impor sanção a servidor."
      },
      {
        "label": "Direitos sociais",
        "article": "CF, art. 6º",
        "studyCommand": "A lista constitucional deve ser lida em conjunto com a disciplina de cada política. Reconhecimento de direito social não elimina requisitos legais próprios.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma aula diferencia direitos sociais de direitos políticos."
      },
      {
        "label": "Nacionalidade: cargos privativos",
        "article": "CF, art. 12, § 3º",
        "studyCommand": "A Constituição reserva a brasileiros natos, entre outros, a presidência da Câmara e do Senado, não todo mandato parlamentar.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um brasileiro naturalizado deseja concorrer ao Senado, preenchidos os demais requisitos."
      },
      {
        "label": "Direitos políticos",
        "article": "CF, art. 15",
        "studyCommand": "A vedação à cassação não elimina as hipóteses constitucionais de perda ou suspensão. Leia a nomenclatura e a causa jurídica.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma autoridade afirma que pode cassar direitos políticos como sanção administrativa genérica."
      },
      {
        "label": "Voto facultativo",
        "article": "CF, art. 14, § 1º",
        "studyCommand": "A Constituição também prevê facultatividade para analfabetos e maiores de setenta anos. Facultativo não significa inexistência de requisitos eleitorais.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa de dezessete anos deseja exercer o direito de voto."
      },
      {
        "label": "Tratados de direitos humanos",
        "article": "CF, art. 5º, § 3º",
        "studyCommand": "Tema, quórum, Casas e turnos são requisitos cumulativos do procedimento qualificado.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um tratado de direitos humanos foi aprovado em cada Casa do Congresso, em dois turnos, por três quintos dos membros."
      },
      {
        "label": "Princípios administrativos",
        "article": "CF, art. 37, caput",
        "studyCommand": "Os princípios devem ser conciliados. Eficiência e publicidade não dispensam legalidade nem proteção de informações legalmente resguardadas.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma equipe memoriza os princípios expressos do caput do art. 37."
      },
      {
        "label": "Concurso público",
        "article": "CF, art. 37, II",
        "studyCommand": "A Constituição distingue cargo efetivo, emprego e cargo em comissão de livre nomeação e exoneração. A exceção não autoriza criar cargos comissionados para funções alheias à sua finalidade.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um órgão pretende preencher cargo efetivo administrativo."
      },
      {
        "label": "Validade de concurso",
        "article": "CF, art. 37, III",
        "studyCommand": "O prazo é de até dois anos, prorrogável uma vez por igual período. Não transforme o máximo em duração obrigatória de todo edital.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um edital fixa prazo de validade de dois anos."
      },
      {
        "label": "Cargos em comissão",
        "article": "CF, art. 37, V",
        "studyCommand": "Funções de confiança são exclusivas de servidores efetivos. Cargos em comissão têm disciplina constitucional de destinação e preenchimento.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma entidade pretende criar cargo em comissão para função puramente operacional rotineira."
      },
      {
        "label": "Criação de autarquia",
        "article": "CF, art. 37, XIX",
        "studyCommand": "O texto distingue criação de autarquia e autorização para instituição de outras entidades. A referência à lei complementar sobre áreas de atuação recai nas fundações.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma lei trata da criação de entidade administrativa autárquica."
      },
      {
        "label": "Responsabilidade estatal",
        "article": "CF, art. 37, § 6º",
        "studyCommand": "A teoria do risco administrativo não é risco integral universal. Dano, atuação e nexo devem ser examinados, inclusive excludentes quando cabíveis.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Agente público, nessa qualidade, causa dano a terceiro."
      },
      {
        "label": "Mandato de deputado",
        "article": "CF, art. 38, I",
        "studyCommand": "O art. 38 traz regras diferentes para mandato federal ou estadual, prefeito e vereador. Não aplique a compatibilidade de horários do vereador a todo mandato.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma servidora assume mandato de deputada federal."
      },
      {
        "label": "Estabilidade",
        "article": "CF, art. 41",
        "studyCommand": "A regra atual não deve ser confundida com disposições anteriores à EC 19/1998. Aprovação no concurso e estabilidade são etapas distintas.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um servidor ingressou por concurso em cargo efetivo."
      },
      {
        "label": "Remuneração e subsídio",
        "article": "CF, art. 37, X",
        "studyCommand": "A reserva legal e a iniciativa adequada são exigências constitucionais. A regra não equivale a autorização automática de reajuste.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um órgão quer elevar remuneração dos servidores apenas por comunicado interno."
      },
      {
        "label": "Direito de greve do servidor",
        "article": "CF, art. 37, VII",
        "studyCommand": "O texto constitucional deve ser conciliado com a disciplina aplicável. Servidores civis e militares não têm regime idêntico.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Servidores civis discutem o exercício do direito de greve."
      }
    ],
    "confusionPairs": [
      "Seguridade: estrutura",
      "Universalidade",
      "Uniformidade urbana e rural",
      "Seletividade e distributividade"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "EC103",
    "axis": "Previdenciário",
    "title": "Emenda Constitucional 103/2019",
    "sourceName": "Emenda Constitucional 103/2019",
    "officialUrl": "https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc103.htm",
    "priority": "ALTÍSSIMA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "A regra provisória exige 65 anos de idade e vinte anos de contribuição.",
      "São exigidos 62 anos de idade e quinze anos de contribuição.",
      "A transição exige 65 anos e quinze anos de contribuição para o homem.",
      "São necessários 93 pontos e trinta anos de contribuição, além dos requisitos aplicáveis."
    ],
    "articleFocus": [
      {
        "label": "Aposentadoria programada: novos filiados",
        "article": "EC 103/2019, art. 19",
        "studyCommand": "Para novos filiados, a mulher tem regra de 62 anos e quinze de contribuição; o homem, 65 e vinte. Não confunda com transição para filiados anteriores.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um homem filiou-se ao RGPS pela primeira vez depois da reforma de 2019 e não integra categoria com regra diferenciada."
      },
      {
        "label": "Aposentadoria programada: mulher",
        "article": "EC 103/2019, art. 19",
        "studyCommand": "A regra geral pós-reforma distingue homens e mulheres. As regras rurais, da pessoa com deficiência e outras hipóteses diferenciadas exigem análise própria.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma mulher ingressou no RGPS depois da reforma e requer aposentadoria pela regra geral."
      },
      {
        "label": "Transição por idade: homem",
        "article": "EC 103/2019, art. 18",
        "studyCommand": "A distinção entre filiação anterior e posterior à reforma muda o tempo exigido. Requisitos de carência devem ser analisados juntamente com o tempo.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um homem já era filiado ao RGPS antes da reforma de 2019 e utiliza a transição por idade."
      },
      {
        "label": "Regra de pontos em 2026",
        "article": "EC 103/2019, art. 15",
        "studyCommand": "A progressão anual leva a 93 pontos para mulheres e 103 para homens em 2026. O tempo mínimo de trinta ou 35 anos continua exigido.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma mulher do RGPS, em atividade comum, busca a regra de pontos no ano de 2026."
      },
      {
        "label": "Idade progressiva em 2026",
        "article": "EC 103/2019, art. 16",
        "studyCommand": "A idade inicial cresce seis meses por ano até o limite legal. Em 2026, a mulher precisa de 59 anos e seis meses e trinta anos de contribuição.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um homem do RGPS utiliza a transição de idade progressiva em 2026, sem regra de professor."
      },
      {
        "label": "Pedágio de 50%",
        "article": "EC 103/2019, art. 17",
        "studyCommand": "A regra é restrita a quem estava a menos de dois anos do tempo mínimo. O cálculo e a elegibilidade não são os mesmos do pedágio de 100%.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Na reforma, uma mulher tinha mais de 28 anos de contribuição e faltava tempo para atingir trinta anos."
      },
      {
        "label": "Pedágio de 100%",
        "article": "EC 103/2019, art. 20",
        "studyCommand": "Para mulher, a idade é 57 anos e o tempo, trinta. O pedágio recai sobre o que faltava na entrada em vigor da reforma, não sobre todo o histórico.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um homem filiado antes da reforma pretende aposentar-se pela transição do pedágio integral."
      },
      {
        "label": "Média após a reforma",
        "article": "EC 103/2019, art. 26",
        "studyCommand": "Não reproduza automaticamente a média dos oitenta por cento maiores de regras antigas. Há situações de direito adquirido e regras específicas que devem ser identificadas.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um benefício sujeito à média da reforma utiliza salários de contribuição desde julho de 1994."
      },
      {
        "label": "Coeficiente geral pós-reforma",
        "article": "EC 103/2019, art. 26, §§ 2º e 5º",
        "studyCommand": "Para mulheres do RGPS, o acréscimo de dois pontos por ano considera o que excede quinze anos. A base geral é 60%, ressalvadas regras específicas.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma mulher se aposenta pela regra geral com vinte anos de contribuição."
      },
      {
        "label": "Incapacidade permanente acidentária",
        "article": "EC 103/2019, art. 26, § 3º, II",
        "studyCommand": "A regra de cem por cento contempla acidente de trabalho, doença profissional e doença do trabalho. Não a estenda automaticamente a todo acidente de qualquer natureza.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma aposentadoria por incapacidade permanente decorre de acidente de trabalho."
      },
      {
        "label": "Pensão após a reforma: cotas",
        "article": "EC 103/2019, art. 23",
        "studyCommand": "Calcule primeiro a cota familiar e depois o rateio. Dependente inválido ou com deficiência pode atrair regra específica.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um segurado falece sob a regra geral atual e deixa dois dependentes, sem deficiência ou invalidez que atraia regra especial."
      },
      {
        "label": "Pensão: cessação de cotas",
        "article": "EC 103/2019, art. 23, § 1º",
        "studyCommand": "Não confunda igualdade de rateio entre habilitados com reversão de cotas após a perda da qualidade. As regras temporais da concessão são determinantes.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Cessa a qualidade de um dos dependentes de pensão concedida sob o sistema atual de cotas."
      },
      {
        "label": "Acumulação de benefícios",
        "article": "EC 103/2019, art. 24",
        "studyCommand": "A emenda permite certas acumulações com cálculo por faixas. Não aplique um percentual único ao valor total nem ignore direitos adquiridos.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa acumula aposentadoria e pensão em hipótese permitida e sujeita à reforma."
      },
      {
        "label": "Conversão de tempo especial",
        "article": "EC 103/2019, art. 25, § 2º",
        "studyCommand": "O corte temporal é essencial: a emenda preserva conversão de tempo cumprido até sua entrada em vigor, observadas as regras, e veda conversão do tempo posterior.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um segurado pretende converter em comum período especial trabalhado integralmente após a reforma."
      },
      {
        "label": "Aposentadoria especial: 25 anos",
        "article": "EC 103/2019, art. 19, § 1º, I",
        "studyCommand": "Identifique a hipótese de quinze, vinte ou 25 anos e a regra temporal. A efetiva exposição não se presume apenas pela denominação profissional.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um novo filiado busca aposentadoria especial na hipótese de 25 anos de efetiva exposição, sem aplicar transição."
      },
      {
        "label": "Direito adquirido",
        "article": "EC 103/2019, art. 3º",
        "studyCommand": "A aquisição depende do preenchimento dos requisitos, não necessariamente do protocolo. É preciso demonstrar a situação na data relevante.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma segurada completou todos os requisitos de uma aposentadoria antes da entrada em vigor da reforma."
      },
      {
        "label": "Contribuição abaixo do mínimo",
        "article": "EC 103/2019, art. 29",
        "studyCommand": "A emenda prevê mecanismos de ajuste, com condições como o mesmo ano civil para as operações pertinentes. Não confunda remuneração inferior ao mínimo com impossibilidade definitiva de regularização.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um segurado teve remuneração mensal inferior ao mínimo após a reforma e deseja validar a competência."
      }
    ],
    "confusionPairs": [
      "Aposentadoria programada: novos filiados",
      "Aposentadoria programada: mulher",
      "Transição por idade: homem",
      "Regra de pontos em 2026"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "L8212",
    "axis": "Previdenciário",
    "title": "Lei 8.212/1991",
    "sourceName": "Lei 8.212/1991",
    "officialUrl": "https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm",
    "priority": "ALTÍSSIMA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "O conceito previdenciário abrange órgãos e entidades da administração direta, indireta e fundacional.",
      "A ausência de finalidade lucrativa não afasta, por si só, a equiparação previdenciária a empresa.",
      "Pessoa ou família que admite empregado doméstico sem finalidade lucrativa enquadra-se como empregador doméstico.",
      "O salário de contribuição é a base de incidência da contribuição, observadas parcelas e limites legais."
    ],
    "articleFocus": [
      {
        "label": "Empresa: conceito previdenciário",
        "article": "Lei 8.212/1991, art. 15, I",
        "studyCommand": "O conceito da lei previdenciária é amplo e não coincide com uma definição comercial restrita. A finalidade lucrativa não é requisito universal.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um órgão público contrata trabalhadores e a equipe discute se está incluído no conceito previdenciário de empresa."
      },
      {
        "label": "Equiparados a empresa",
        "article": "Lei 8.212/1991, art. 15, parágrafo único",
        "studyCommand": "Associações e outras entidades podem ser equiparadas a empresa. Eventual imunidade tem pressupostos próprios, não decorre simplesmente de não distribuir lucro.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma associação sem fins lucrativos utiliza mão de obra remunerada."
      },
      {
        "label": "Empregador doméstico",
        "article": "Lei 8.212/1991, art. 15, II",
        "studyCommand": "A definição considera pessoa ou família, âmbito residencial e ausência de finalidade lucrativa. Condomínio e empresa não se confundem com unidade familiar.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma família contrata trabalhador para sua residência, sem finalidade lucrativa."
      },
      {
        "label": "Salário de contribuição",
        "article": "Lei 8.212/1991, art. 28",
        "studyCommand": "A lei define parcelas integrantes, exclusões e limites. Base de contribuição, salário de benefício e renda mensal não são sinônimos.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um empregado recebe remuneração pelo trabalho e a equipe calcula a contribuição previdenciária."
      },
      {
        "label": "Décimo terceiro e custeio",
        "article": "Lei 8.212/1991, art. 28, § 7º",
        "studyCommand": "A gratificação natalina recebe tratamento específico na contribuição. Sua incidência não significa inclusão idêntica em qualquer cálculo de benefício.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma empresa paga gratificação natalina ao empregado."
      },
      {
        "label": "Férias indenizadas",
        "article": "Lei 8.212/1991, art. 28, § 9º, d",
        "studyCommand": "A hipótese trata de férias indenizadas. Não amplie a exclusão a férias gozadas ou a verbas diferentes sem examinar a regra e a jurisprudência próprias.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Na rescisão, uma empregada recebe férias indenizadas e o adicional correspondente."
      },
      {
        "label": "Vale-transporte",
        "article": "Lei 8.212/1991, art. 28, § 9º, f",
        "studyCommand": "A exclusão é legal e depende da natureza e das condições da parcela. Não confunda ressarcimento de deslocamento com remuneração habitual disfarçada.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma empresa concede vale-transporte nos termos da legislação própria."
      },
      {
        "label": "Participação nos lucros",
        "article": "Lei 8.212/1991, art. 28, § 9º, j",
        "studyCommand": "A exclusão exige observância da legislação própria. O simples rótulo contábil não permite afastar contribuição de remuneração ordinária.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma empresa paga participação nos lucros conforme a lei específica."
      },
      {
        "label": "Facultativo: base mínima",
        "article": "Lei 8.212/1991, art. 28, III e § 3º",
        "studyCommand": "A base não é uma remuneração de emprego inexistente. Deve observar os limites e o plano de contribuição legalmente adotado.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa sem atividade remunerada escolhe contribuir como facultativa."
      },
      {
        "label": "Plano simplificado de 11%",
        "article": "Lei 8.212/1991, art. 21, § 2º, I",
        "studyCommand": "A redução de alíquota vem acompanhada de limitações. Para contagem recíproca, examine a complementação legal até 20%, com os acréscimos cabíveis.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um facultativo pretende recolher pelo plano simplificado de 11% sobre o mínimo."
      },
      {
        "label": "Facultativo de baixa renda",
        "article": "Lei 8.212/1991, art. 21, § 2º, II, b, e § 4º",
        "studyCommand": "Não basta estar desempregado. Exigem-se dedicação doméstica na própria residência, ausência de renda própria, baixa renda familiar e inscrição cadastral conforme a lei.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa sem renda própria dedica-se exclusivamente ao trabalho doméstico em sua residência e atende aos requisitos cadastrais e familiares."
      },
      {
        "label": "MEI: contribuição reduzida",
        "article": "Lei 8.212/1991, art. 21, § 2º, II, a",
        "studyCommand": "O MEI é contribuinte individual e possui regime simplificado próprio. Não se confunde com facultativo de baixa renda, embora haja alíquota reduzida em ambas as hipóteses.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa regularmente enquadrada como microempreendedora individual recolhe a contribuição previdenciária do seu regime."
      },
      {
        "label": "Recolhimento do facultativo",
        "article": "Lei 8.212/1991, art. 30, II",
        "studyCommand": "A regra mensal do facultativo é distinta de prazos empresariais. A legislação também admite formas específicas, como recolhimento trimestral quando atendidos seus pressupostos.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um facultativo recolhe mensalmente, por iniciativa própria, a competência de abril."
      },
      {
        "label": "Recolhimento trimestral",
        "article": "Lei 8.212/1991, art. 30, § 15",
        "studyCommand": "A existência da opção impede afirmar que o recolhimento mensal é a única forma possível. A base e os requisitos regulamentares devem ser observados.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um facultativo contribui sobre o salário mínimo e avalia uma opção legal de pagamento."
      },
      {
        "label": "Receitas da seguridade",
        "article": "Lei 8.212/1991, arts. 11 e 27",
        "studyCommand": "A classificação legal inclui diferentes origens. Multas, juros e atualização de créditos, quando previstos, não devem ser excluídos de forma arbitrária.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma equipe classifica receitas orçamentárias da seguridade."
      },
      {
        "label": "Associação desportiva",
        "article": "Lei 8.212/1991, art. 22, § 6º",
        "studyCommand": "A hipótese é a associação prevista no art. 22, § 6º. Não extrapole para SAF ou para bases não contempladas; legislação especial pode alterar o enquadramento.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma associação desportiva que mantém equipe de futebol profissional é analisada sob o regime substitutivo específico da lei, sem enquadramento como SAF."
      },
      {
        "label": "Segurado especial: comercialização",
        "article": "Lei 8.212/1991, art. 25",
        "studyCommand": "O custeio sobre a receita bruta da comercialização tem disciplina própria. A contribuição facultativa adicional não muda automaticamente a condição de segurado especial.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma segurada especial comercializa sua produção rural."
      },
      {
        "label": "Desconto do empregado",
        "article": "Lei 8.212/1991, art. 30, I",
        "studyCommand": "Arrecadação e recolhimento são obrigações do responsável legal. A retenção não repassada pode produzir consequências tributárias e penais.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma empresa paga salários a empregados e recolhe as contribuições devidas."
      },
      {
        "label": "Atividades concomitantes",
        "article": "Lei 8.212/1991, art. 12, § 2º",
        "studyCommand": "A obrigatoriedade decorre de cada atividade abrangida. A apuração das contribuições deve coordenar os vínculos e os limites legais.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa exerce emprego e atividade autônoma, ambos abrangidos pelo RGPS."
      }
    ],
    "confusionPairs": [
      "Empresa: conceito previdenciário",
      "Equiparados a empresa",
      "Empregador doméstico",
      "Salário de contribuição"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "L8213",
    "axis": "Previdenciário",
    "title": "Lei 8.213/1991",
    "sourceName": "Lei 8.213/1991",
    "officialUrl": "https://www.planalto.gov.br/ccivil_03/leis/l8213cons.htm",
    "priority": "ALTÍSSIMA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "Marina enquadra-se como segurada empregada do RGPS.",
      "O vereador é segurado obrigatório do RGPS, na categoria empregado.",
      "O ministro enquadra-se como contribuinte individual.",
      "O enquadramento descrito é o de trabalhador avulso."
    ],
    "articleFocus": [
      {
        "label": "Empregado e subordinação",
        "article": "Lei 8.213/1991, art. 11, I",
        "studyCommand": "A classificação decorre da realidade da atividade. A filiação obrigatória do empregado não depende do recolhimento correto pela empresa.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Marina presta serviço não eventual a uma empresa, mediante remuneração e sob subordinação."
      },
      {
        "label": "Mandato eletivo",
        "article": "Lei 8.213/1991, art. 11, I, j",
        "studyCommand": "O exercício de mandato eletivo sem vinculação ao RPPS é hipótese legal de enquadramento como empregado para fins previdenciários.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um vereador exerce mandato remunerado e não está vinculado a regime próprio."
      },
      {
        "label": "Ministro religioso",
        "article": "Lei 8.213/1991, art. 11, V, c",
        "studyCommand": "A lei inclui o ministro de confissão religiosa e membros de institutos religiosos na categoria contribuinte individual; não confunda finalidade religiosa com facultatividade.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um ministro de confissão religiosa exerce sua atividade e consulta seu enquadramento previdenciário."
      },
      {
        "label": "Trabalhador avulso",
        "article": "Lei 8.213/1991, art. 11, VI; RPS, art. 9º, VI",
        "studyCommand": "A prestação sem vínculo e a intermediação legal distinguem o avulso do contribuinte individual. Não basta trabalhar para clientes diferentes.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um trabalhador presta serviços a várias empresas, sem vínculo empregatício, com intermediação legal do sindicato ou do órgão gestor."
      },
      {
        "label": "Segurado especial rural",
        "article": "Lei 8.213/1991, art. 11, VII",
        "studyCommand": "Para o produtor agropecuário, a área não superior a quatro módulos fiscais integra os requisitos. Há condições próprias para a economia familiar e exceções legais.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma família explora atividade agropecuária em três módulos fiscais, em regime de economia familiar, sem empregados permanentes."
      },
      {
        "label": "Economia familiar",
        "article": "Lei 8.213/1991, art. 11, § 1º",
        "studyCommand": "A produção pode ser comercializada. O núcleo do conceito é a indispensabilidade do trabalho familiar e a colaboração, observadas as condições da lei.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Pais e filhos trabalham em colaboração no cultivo indispensável à subsistência e ao desenvolvimento socioeconômico da família."
      },
      {
        "label": "Turismo na propriedade rural",
        "article": "Lei 8.213/1991, art. 11, § 8º, II",
        "studyCommand": "O limite legal é anual. A tolerância não dispensa os demais requisitos de segurada especial nem autoriza atividade turística ilimitada.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma segurada especial explora turismo, inclusive hospedagem, em sua propriedade por 100 dias no ano."
      },
      {
        "label": "Atividade remunerada temporária rural",
        "article": "Lei 8.213/1991, art. 11, § 9º, III",
        "studyCommand": "A exceção é de até 120 dias corridos ou intercalados no ano civil. As contribuições da atividade remunerada continuam devidas quando cabíveis.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um segurado especial exerce atividade remunerada por 90 dias, intercalados no mesmo ano civil."
      },
      {
        "label": "Facultativo",
        "article": "Lei 8.213/1991, art. 13, e RPS, art. 11",
        "studyCommand": "A categoria facultativo protege quem não exerce atividade de filiação obrigatória e opta por contribuir. A filiação exige o primeiro recolhimento sem atraso.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Lucas, estudante de 18 anos, não exerce atividade que o enquadre como segurado obrigatório."
      },
      {
        "label": "Aposentado que retorna ao trabalho",
        "article": "Lei 8.213/1991, art. 11, § 3º, e art. 18, § 2º",
        "studyCommand": "O retorno à atividade implica contribuição, mas não permite automaticamente recalcular ou conceder outra aposentadoria com essas contribuições. Há prestações restritas no art. 18, § 2º.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma aposentada pelo RGPS volta a exercer emprego remunerado abrangido pelo mesmo regime."
      },
      {
        "label": "Classes de dependentes",
        "article": "Lei 8.213/1991, art. 16",
        "studyCommand": "Cônjuge, companheiro e filhos legalmente enquadrados integram a primeira classe. A exclusão opera entre classes, não entre dependentes da mesma classe.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um segurado falece deixando cônjuge habilitado e pais economicamente dependentes."
      },
      {
        "label": "Dependência presumida",
        "article": "Lei 8.213/1991, art. 16, § 4º",
        "studyCommand": "A presunção da primeira classe não se estende automaticamente a pais e irmãos. Equiparados a filhos exigem os requisitos legais específicos.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "O INSS analisa pedidos de pensão formulados pelo cônjuge e, em outro caso, pelos pais."
      },
      {
        "label": "Filho universitário",
        "article": "Lei 8.213/1991, art. 16, I, e art. 77",
        "studyCommand": "A regra previdenciária não se confunde com alimentos do direito de família. As exceções por invalidez ou deficiência devem ser examinadas conforme a lei.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um filho capaz, não emancipado e sem deficiência relevante completa 21 anos enquanto cursa universidade."
      },
      {
        "label": "Enteado e menor tutelado",
        "article": "Lei 8.213/1991, art. 16, § 2º",
        "studyCommand": "Não estenda automaticamente a presunção do filho ao enteado e ao tutelado. Observe os requisitos expressos e as questões jurisprudenciais quando o caso envolver guarda.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa pede pensão na condição de enteada do segurado falecido."
      },
      {
        "label": "União estável e prova",
        "article": "Lei 8.213/1991, art. 16, § 5º",
        "studyCommand": "A lei prevê início de prova material contemporânea e exceções por força maior ou caso fortuito. Não confunda inexistência de casamento com inexistência de dependência.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma requerente pretende provar união estável apenas por testemunhas, sem alegar força maior ou caso fortuito."
      },
      {
        "label": "Qualidade durante benefício",
        "article": "Lei 8.213/1991, art. 15, I",
        "studyCommand": "A exceção legal do auxílio-acidente é decisiva. Não se pode generalizar que qualquer prestação mantém indefinidamente a qualidade de segurado.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um segurado está em gozo de benefício previdenciário e não exerce atividade remunerada."
      },
      {
        "label": "Período de graça básico",
        "article": "Lei 8.213/1991, art. 15, II",
        "studyCommand": "A regra de doze meses pode receber prorrogações. A data exata da perda ainda depende do art. 15, § 4º, e do vencimento da contribuição subsequente.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um empregado deixa o trabalho e cessa as contribuições, sem hipótese especial de prorrogação."
      },
      {
        "label": "Prorrogação por contribuições",
        "article": "Lei 8.213/1991, art. 15, § 1º",
        "studyCommand": "A expressão legal é mais de 120 contribuições sem perda da qualidade no intervalo relevante. Ela não deve ser trocada por dez ou doze contribuições.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa possui mais de 120 contribuições mensais sem interrupção que tenha causado perda da qualidade."
      },
      {
        "label": "Prorrogação por desemprego",
        "article": "Lei 8.213/1991, art. 15, § 2º",
        "studyCommand": "Período de graça preserva a qualidade, não acrescenta contribuições à carência. A comprovação deve ser apreciada conforme a legislação e a jurisprudência pertinente.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um segurado comprova desemprego na forma admitida pelo ordenamento."
      },
      {
        "label": "Facultativo e período de graça",
        "article": "Lei 8.213/1991, art. 15, VI",
        "studyCommand": "Não transfira automaticamente as prorrogações próprias da cessação da atividade obrigatória para o segurado facultativo.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma segurada facultativa interrompe seus recolhimentos."
      },
      {
        "label": "Serviço militar",
        "article": "Lei 8.213/1991, art. 15, V",
        "studyCommand": "A lei estabelece prazo próprio de três meses, distinto do prazo do facultativo e do prazo básico ligado à cessação de atividade.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um segurado é licenciado após incorporação às Forças Armadas para serviço militar."
      },
      {
        "label": "Livramento do segurado recluso",
        "article": "Lei 8.213/1991, art. 15, IV",
        "studyCommand": "O art. 15 disciplina manutenção de qualidade. Esse prazo não se confunde com a duração do auxílio-reclusão pago aos dependentes.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um segurado recluso é posto em liberdade e consulta o período de manutenção de sua qualidade."
      },
      {
        "label": "Carência e tempo de contribuição",
        "article": "Lei 8.213/1991, arts. 24 e 27",
        "studyCommand": "Os conceitos podem produzir resultados diferentes, especialmente em pagamentos em atraso e períodos sem contribuição. A carência é aferida em contribuições mensais.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa soma períodos de trabalho e pretende tratar qualquer dia trabalhado como contribuição mensal de carência."
      },
      {
        "label": "Carência por incapacidade",
        "article": "Lei 8.213/1991, arts. 25, I, e 26, II",
        "studyCommand": "A regra geral de doze contribuições comporta dispensa por acidente e hipóteses legais de doença. Qualidade de segurado e incapacidade são requisitos distintos.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma segurada pede benefício por incapacidade decorrente de doença comum, sem hipótese de dispensa."
      },
      {
        "label": "Acidente de qualquer natureza",
        "article": "Lei 8.213/1991, art. 26, II",
        "studyCommand": "Dispensa de carência não dispensa incapacidade nem qualidade de segurado. A exceção não se limita a acidente laboral.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um segurado sofre acidente doméstico e fica temporariamente incapaz para o trabalho."
      },
      {
        "label": "Auxílio-reclusão: carência",
        "article": "Lei 8.213/1991, art. 25, IV",
        "studyCommand": "As 24 contribuições não se confundem com tempo de prisão. O benefício tem ainda requisitos de baixa renda e regime prisional.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Os dependentes pedem auxílio-reclusão por prisão atual e submetida às regras vigentes."
      },
      {
        "label": "Pensão: ausência de carência",
        "article": "Lei 8.213/1991, art. 26, I, e art. 77",
        "studyCommand": "As 18 contribuições e os dois anos de casamento ou união estável se relacionam à duração em hipóteses legais, não a uma carência geral da pensão.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um segurado falece após poucas contribuições e deixa dependentes."
      },
      {
        "label": "Recuperação da carência",
        "article": "Lei 8.213/1991, art. 27-A",
        "studyCommand": "Para incapacidade com carência de doze, a regra exige seis novas contribuições e o total necessário. Não aplique ao salário-maternidade a exigência declarada inconstitucional.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Após perder a qualidade, uma pessoa volta ao RGPS e precisa aproveitar contribuições antigas para benefício por incapacidade comum."
      },
      {
        "label": "Salário de benefício e renda mensal",
        "article": "Lei 8.213/1991, arts. 28 a 40; EC 103/2019, art. 26",
        "studyCommand": "Identifique a base de cálculo, o coeficiente e os limites da prestação. Há benefícios com regras próprias e efeitos da reforma de 2019.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um relatório apresenta a média contributiva como se fosse necessariamente o valor final de todo benefício."
      },
      {
        "label": "Reajuste previdenciário",
        "article": "Lei 8.213/1991, art. 41-A",
        "studyCommand": "O reajuste tem disciplina legal. Não confunda a atualização dos benefícios acima do piso com a fixação anual do salário mínimo.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma aposentadoria acima do piso é reajustada segundo a regra previdenciária."
      },
      {
        "label": "Incapacidade temporária: empregado",
        "article": "Lei 8.213/1991, art. 60",
        "studyCommand": "A regra dos primeiros quinze dias refere-se ao empregado de empresa. Outras categorias e requerimentos tardios têm disciplina própria.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um empregado de empresa permanece incapaz por 25 dias consecutivos e preenche os requisitos."
      },
      {
        "label": "Doença preexistente",
        "article": "Lei 8.213/1991, arts. 42, § 2º, e 59, § 1º",
        "studyCommand": "O foco é a incapacidade e sua relação com a filiação. A lei ressalva progressão ou agravamento, sem afastar os demais requisitos.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa ingressa no RGPS com doença que posteriormente progride e causa incapacidade."
      },
      {
        "label": "Incapacidade permanente",
        "article": "Lei 8.213/1991, art. 42",
        "studyCommand": "A avaliação combina incapacidade e insuscetibilidade de reabilitação. Incapacidade para a atividade habitual, isoladamente, não caracteriza toda hipótese de aposentadoria permanente.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma segurada está incapaz e não pode ser reabilitada para atividade que lhe garanta subsistência."
      },
      {
        "label": "Adicional de 25%",
        "article": "Lei 8.213/1991, art. 45",
        "studyCommand": "A regra é específica da aposentadoria por incapacidade permanente, requer assistência permanente e cessa com a morte, sem incorporação à pensão.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um aposentado por incapacidade permanente necessita de assistência permanente de outra pessoa."
      },
      {
        "label": "Retorno voluntário à atividade",
        "article": "Lei 8.213/1991, art. 46",
        "studyCommand": "A aposentadoria por incapacidade permanente pressupõe impossibilidade laboral nos termos legais. Não confunda com aposentadoria programada, compatível com retorno ao trabalho.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um aposentado por incapacidade permanente retorna voluntariamente a atividade remunerada."
      },
      {
        "label": "Auxílio-acidente: natureza",
        "article": "Lei 8.213/1991, art. 86",
        "studyCommand": "A sequela deve reduzir a capacidade habitual. O benefício é indenizatório; acidente de qualquer natureza pode originá-lo para as categorias contempladas.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Após consolidação de lesão, restou sequela definitiva que reduziu a capacidade para o trabalho habitual de segurado coberto."
      },
      {
        "label": "Auxílio-acidente: categorias",
        "article": "Lei 8.213/1991, art. 18, § 1º",
        "studyCommand": "As categorias abrangidas são empregado, doméstico, avulso e segurado especial. Contribuinte individual e facultativo não recebem essa prestação por tais vínculos.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um contribuinte individual pede auxílio-acidente exclusivamente com base em sua categoria de autônomo."
      },
      {
        "label": "Auxílio-acidente e aposentadoria",
        "article": "Lei 8.213/1991, art. 86, §§ 1º a 3º",
        "studyCommand": "Não confunda a possibilidade de trabalhar com a possibilidade de acumular aposentadoria. Eventuais situações antigas exigem exame temporal específico.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma segurada recebe auxílio-acidente e passa a receber aposentadoria sob as regras atuais."
      },
      {
        "label": "Auxílio-acidente: coeficiente",
        "article": "Lei 8.213/1991, art. 86, § 1º",
        "studyCommand": "A referência é o salário de benefício. Não troque o percentual pelo do auxílio por incapacidade temporária ou pelo adicional de assistência permanente.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um caso atual de auxílio-acidente exige a aplicação do coeficiente legal sobre o salário de benefício."
      },
      {
        "label": "Salário-família: destinatários",
        "article": "Lei 8.213/1991, arts. 65 a 70",
        "studyCommand": "A prestação alcança empregado, doméstico e avulso de baixa renda, além de hipóteses legais de aposentados. Há requisitos relativos ao filho e à documentação.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma empregada de baixa renda possui filho de dez anos e apresenta os documentos exigidos."
      },
      {
        "label": "Salário-família: filho inválido",
        "article": "Lei 8.213/1991, art. 65",
        "studyCommand": "A lei contempla filho ou equiparado até quatorze anos ou inválido de qualquer idade. O enquadramento e a prova devem ser verificados.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um trabalhador de categoria coberta tem filho inválido maior de quatorze anos."
      },
      {
        "label": "Salário-família: ambos os pais",
        "article": "Lei 8.213/1991, arts. 65 a 70; RPS, art. 82",
        "studyCommand": "O direito é examinado para cada segurado. A existência de filho comum não impõe exclusão automática de um dos pais.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Pai e mãe são segurados de categorias cobertas e ambos atendem às exigências do salário-família."
      },
      {
        "label": "Salário-maternidade: duração básica",
        "article": "Lei 8.213/1991, art. 71",
        "studyCommand": "A regra básica é de 120 dias. Internação prolongada e situações legais especiais podem modificar o período; não generalize a duração ordinária como limite absoluto.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma segurada tem parto sem hipótese especial de prorrogação."
      },
      {
        "label": "Salário-maternidade: adoção",
        "article": "Lei 8.213/1991, art. 71-A",
        "studyCommand": "A proteção alcança segurado ou segurada na adoção e guarda para adoção. Não se deve confundir com qualquer modalidade de guarda.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um segurado adota criança e preenche os requisitos previdenciários."
      },
      {
        "label": "Salário-maternidade: afastamento",
        "article": "Lei 8.213/1991, art. 71-C",
        "studyCommand": "A prestação substitui renda durante o afastamento protegido. Examine atividades concomitantes e regras específicas sem eliminar a exigência legal.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma segurada pretende receber salário-maternidade sem se afastar da atividade abrangida pelo benefício."
      },
      {
        "label": "Pensão por morte: fato gerador",
        "article": "Lei 8.213/1991, art. 74",
        "studyCommand": "A proteção se destina aos dependentes do segurado falecido. Qualidade de segurado, direito adquirido a aposentadoria e condição de dependente exigem exame próprio.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um segurado falece sem estar aposentado e deixa dependente legal."
      },
      {
        "label": "Pensão: início para menor de dezesseis",
        "article": "Lei 8.213/1991, art. 74, I",
        "studyCommand": "Para filhos menores de dezesseis anos, a lei prevê 180 dias. Para os demais dependentes, o prazo do inciso I é de noventa dias.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um filho menor de dezesseis anos requer a pensão 150 dias após o óbito."
      },
      {
        "label": "Pensão: requerimento tardio",
        "article": "Lei 8.213/1991, art. 74, II",
        "studyCommand": "Ultrapassado o prazo legal para retroação, aplica-se em regra a data do requerimento. Isso não é o mesmo que perder definitivamente o direito de pedir.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um cônjuge capaz pede pensão pela primeira vez 140 dias após o óbito, sem hipótese excepcional."
      },
      {
        "label": "Pensão: duração inicial reduzida",
        "article": "Lei 8.213/1991, art. 77, § 2º, V, b, e § 2º-A",
        "studyCommand": "Contribuições e tempo de união influenciam a duração. Acidente de qualquer natureza e outras exceções precisam ser examinados antes de aplicar mecanicamente quatro meses.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um segurado morre de doença comum após dez contribuições; o cônjuge é capaz e não há exceção legal."
      },
      {
        "label": "Pensão: rateio",
        "article": "Lei 8.213/1991, art. 77, caput",
        "studyCommand": "A renda total da pensão e seu rateio são etapas diferentes. A igualdade no rateio não significa concessão de um benefício integral para cada dependente.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Dois dependentes habilitados da mesma classe têm direito à pensão."
      },
      {
        "label": "Auxílio-reclusão: destinatário",
        "article": "Lei 8.213/1991, art. 80",
        "studyCommand": "É benefício previdenciário condicionado. Qualidade, carência, baixa renda, regime fechado e demais condições devem ser verificados.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um segurado de baixa renda é recolhido à prisão em regime fechado e seus dependentes preenchem os requisitos."
      },
      {
        "label": "Auxílio-reclusão: baixa renda",
        "article": "Lei 8.213/1991, art. 80, § 4º",
        "studyCommand": "O parâmetro legal recai sobre o segurado e a média prevista, com as regras regulamentares aplicáveis. Evite valores monetários desatualizados de editais antigos.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "A equipe apura o critério de baixa renda para uma prisão atual."
      },
      {
        "label": "Auxílio-reclusão: regime",
        "article": "Lei 8.213/1991, art. 80",
        "studyCommand": "A regra atual não deve ser confundida com situações anteriores à alteração legislativa. O enunciado fixa o recorte temporal.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "A prisão ocorreu sob as regras atuais, mas o segurado cumpre pena em regime aberto."
      },
      {
        "label": "Décimo terceiro previdenciário",
        "article": "Lei 8.213/1991, art. 40",
        "studyCommand": "O INSS operacionaliza benefícios de naturezas diferentes. O BPC é assistencial e não gera abono anual nem pensão por morte.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa recebe aposentadoria do RGPS e outra recebe BPC."
      },
      {
        "label": "Decadência da revisão",
        "article": "Lei 8.213/1991, art. 103",
        "studyCommand": "A regra trata da revisão do ato de concessão, não deve ser aplicada indistintamente ao direito de pedir benefício inicialmente negado. O termo inicial legal precisa ser observado.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um beneficiário pretende revisar o ato de concessão e está sujeito à regra decadencial geral."
      },
      {
        "label": "Prescrição de prestações",
        "article": "Lei 8.213/1991, art. 103, parágrafo único",
        "studyCommand": "Distinga prescrição das prestações e decadência da revisão. Há proteção específica para situações legalmente excepcionadas.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um processo discute parcelas previdenciárias vencidas e o titular não se enquadra em exceção protetiva."
      },
      {
        "label": "Anulação de benefício favorável",
        "article": "Lei 8.213/1991, art. 103-A",
        "studyCommand": "A regra previdenciária especial não se confunde com o prazo geral de cinco anos da Lei 9.784. O caso exige distinguir concessão ilegal, revisão e má-fé.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "O INSS apura ato favorável ao beneficiário praticado há muitos anos, sem má-fé comprovada."
      },
      {
        "label": "Serviço social previdenciário",
        "article": "Lei 8.213/1991, art. 88",
        "studyCommand": "O serviço social facilita o acesso a direitos, com prioridade legal aos segurados em benefício por incapacidade temporária, aposentados e pensionistas, conforme a disciplina aplicável.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma equipe orienta usuários sobre direitos previdenciários e meios para exercê-los."
      },
      {
        "label": "Reabilitação profissional",
        "article": "Lei 8.213/1991, art. 89",
        "studyCommand": "O serviço procura permitir participação no mercado de trabalho e no contexto social. Não é promessa automática de contratação.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma segurada perdeu capacidade para sua ocupação habitual, mas pode ser preparada para outra atividade."
      },
      {
        "label": "Certificado de reabilitação",
        "article": "Lei 8.213/1991, art. 92",
        "studyCommand": "O certificado atesta a reabilitação e as atividades possíveis. Não cria vínculo de emprego nem substitui requisitos de profissões regulamentadas.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa conclui o processo de reabilitação profissional."
      },
      {
        "label": "CAT: prazo",
        "article": "Lei 8.213/1991, art. 22",
        "studyCommand": "No caso de morte, a comunicação é imediata à autoridade competente. A CAT não depende de afastamento prolongado.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma empresa toma conhecimento de acidente de trabalho sem morte ocorrido com empregado."
      },
      {
        "label": "CAT: omissão da empresa",
        "article": "Lei 8.213/1991, art. 22, §§ 2º e 3º",
        "studyCommand": "A legitimação alternativa evita que a omissão impeça o registro. Ela não retira a responsabilidade da empresa pela falta.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "A empresa se recusa a emitir a Comunicação de Acidente de Trabalho."
      },
      {
        "label": "Acidente de trabalho: trajeto",
        "article": "Lei 8.213/1991, art. 21, IV, d",
        "studyCommand": "A lei inclui o percurso residência-trabalho e vice-versa, qualquer que seja o meio de locomoção, observadas as circunstâncias do caso.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um empregado sofre acidente no percurso regular entre residência e trabalho, sob a legislação atual."
      },
      {
        "label": "Estabilidade acidentária",
        "article": "Lei 8.213/1991, art. 118",
        "studyCommand": "A regra legal estabelece doze meses e independe de percepção de auxílio-acidente. Hipóteses jurisprudenciais específicas devem ser analisadas quando expressamente propostas.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um empregado retorna após cessação de auxílio por incapacidade temporária acidentário, presentes os requisitos legais."
      },
      {
        "label": "Justificação administrativa",
        "article": "Lei 8.213/1991, art. 108; RPS, arts. 142 a 151",
        "studyCommand": "Justificação é meio probatório, não benefício autônomo. Exigências de prova material e limites quanto a fatos que exigem registro público continuam relevantes.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa precisa suprir insuficiência documental sobre fato relevante ao reconhecimento de direito previdenciário."
      },
      {
        "label": "CNIS: prova e retificação",
        "article": "Lei 8.213/1991, art. 29-A",
        "studyCommand": "O CNIS é referência para vínculos, remunerações e contribuições, mas não é infalível. A retificação deve observar prova e procedimento próprios.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "O Cadastro Nacional de Informações Sociais apresenta vínculo com data incorreta."
      },
      {
        "label": "CTC e contagem dupla",
        "article": "Lei 8.213/1991, art. 96",
        "studyCommand": "A Certidão de Tempo de Contribuição deve respeitar o efetivo período e sua utilização. Atividades concomitantes com contribuições distintas exigem análise própria.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um segurado pretende usar o mesmo período certificado em aposentadorias de dois regimes."
      },
      {
        "label": "Prova rural",
        "article": "Lei 8.213/1991, art. 55, § 3º",
        "studyCommand": "Testemunhos podem complementar início de prova material. A regra não é ausência total de prova oral, mas insuficiência de prova exclusivamente testemunhal, ressalvadas exceções.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa pretende comprovar tempo rural apenas com depoimentos, sem hipótese legal excepcional."
      }
    ],
    "confusionPairs": [
      "Empregado e subordinação",
      "Mandato eletivo",
      "Ministro religioso",
      "Trabalhador avulso"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "L8112",
    "axis": "Conhecimentos básicos",
    "title": "Lei 8.112/1990",
    "sourceName": "Lei 8.112/1990",
    "officialUrl": "https://www.planalto.gov.br/ccivil_03/leis/l8112cons.htm",
    "priority": "ALTA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "Cargo estatutário e emprego público são vínculos distintos, regidos por disciplinas próprias.",
      "Ascensão e transferência não integram as formas atuais válidas de provimento previstas no art. 8º.",
      "O prazo geral é de trinta dias contados da publicação do ato de provimento.",
      "O prazo geral para entrar em exercício é de quinze dias contados da posse."
    ],
    "articleFocus": [
      {
        "label": "Cargo, emprego e função",
        "article": "Lei 8.112/1990, arts. 2º e 3º; CF, art. 37",
        "studyCommand": "Cargo reúne atribuições e responsabilidades na estrutura organizacional. Emprego público é vínculo contratual; funções podem existir segundo diferentes hipóteses constitucionais.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um órgão compara vínculo estatutário e contrato de emprego público."
      },
      {
        "label": "Provimento",
        "article": "Lei 8.112/1990, art. 8º",
        "studyCommand": "Nomeação, promoção e formas de retorno legalmente previstas não autorizam transposição inconstitucional de carreira. Ascensão e transferência foram afastadas.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma lista de formas de provimento inclui ascensão e transferência como mecanismos atuais de ingresso em carreira diversa."
      },
      {
        "label": "Posse",
        "article": "Lei 8.112/1990, art. 13",
        "studyCommand": "Há situações legais que afetam a contagem. Não confunda os trinta dias para posse com quinze dias para entrada em exercício.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa nomeada para cargo público pergunta o prazo geral para posse."
      },
      {
        "label": "Exercício",
        "article": "Lei 8.112/1990, art. 15",
        "studyCommand": "Posse e exercício são atos distintos. A contagem deve observar as hipóteses específicas previstas em lei.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um servidor tomou posse e deve iniciar suas atribuições."
      },
      {
        "label": "Readaptação",
        "article": "Lei 8.112/1990, art. 24",
        "studyCommand": "A limitação é verificada por inspeção médica. O instituto procura adequar as atribuições, sem dispensar requisitos do cargo.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um servidor apresenta limitação física ou mental compatível com atribuições de outro cargo."
      },
      {
        "label": "Reintegração",
        "article": "Lei 8.112/1990, art. 28",
        "studyCommand": "Reintegração decorre da invalidação da demissão. Não confunda com recondução, reversão ou aproveitamento.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "A demissão de servidor estável foi invalidada por decisão administrativa ou judicial."
      },
      {
        "label": "Recondução",
        "article": "Lei 8.112/1990, art. 29",
        "studyCommand": "A recondução também pode decorrer da reintegração do anterior ocupante. São hipóteses distintas de sanção disciplinar.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Servidor estável não é aprovado no estágio probatório relativo a outro cargo."
      },
      {
        "label": "Remoção",
        "article": "Lei 8.112/1990, art. 36",
        "studyCommand": "Remoção refere-se ao servidor no mesmo quadro. Redistribuição refere-se ao deslocamento de cargo nas condições legais.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um servidor é deslocado no âmbito do mesmo quadro, com ou sem mudança de sede."
      },
      {
        "label": "Redistribuição",
        "article": "Lei 8.112/1990, art. 37",
        "studyCommand": "A redistribuição tem requisitos legais e visa ajustar lotação e força de trabalho. Não é mecanismo livre de escolha de nova carreira.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um cargo de provimento efetivo é deslocado para outro órgão ou entidade do mesmo Poder, atendidos os pressupostos."
      },
      {
        "label": "Vacância",
        "article": "Lei 8.112/1990, art. 33",
        "studyCommand": "Vacância não é sinônimo de punição. A lei prevê diversas causas, como exoneração, promoção, aposentadoria e posse em cargo inacumulável.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma servidora toma posse em outro cargo inacumulável."
      },
      {
        "label": "Exoneração e demissão",
        "article": "Lei 8.112/1990, arts. 34 e 127",
        "studyCommand": "A distinção evita tratar saída não punitiva como sanção. Demissão integra o regime disciplinar; exoneração possui hipóteses próprias.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa solicita desligamento do cargo e não responde a sanção disciplinar por esse fato."
      },
      {
        "label": "Dever de obediência",
        "article": "Lei 8.112/1990, art. 116, IV",
        "studyCommand": "Hierarquia não elimina legalidade e responsabilidade. O caso exige reconhecer a ilegalidade manifesta e seguir os meios adequados de comunicação.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma chefia dá ordem manifestamente ilegal ao subordinado."
      },
      {
        "label": "Acumulação de sanções",
        "article": "Lei 8.112/1990, arts. 121 a 126",
        "studyCommand": "A absolvição criminal que nega fato ou autoria repercute na esfera administrativa. A independência não é absoluta.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma conduta de servidor é examinada nas esferas civil, penal e administrativa."
      },
      {
        "label": "Advertência",
        "article": "Lei 8.112/1990, art. 129",
        "studyCommand": "A forma escrita é exigida pela lei. Competência, apuração e proporcionalidade devem ser observadas.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "A autoridade aplica advertência nas hipóteses legais."
      },
      {
        "label": "Suspensão",
        "article": "Lei 8.112/1990, art. 130",
        "studyCommand": "A lei disciplina hipóteses e possível conversão em multa quando conveniente ao serviço. O limite não elimina o dever de fundamentação.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma falta admite suspensão e a autoridade avalia o limite legal ordinário."
      },
      {
        "label": "Abandono de cargo",
        "article": "Lei 8.112/1990, art. 138",
        "studyCommand": "Abandono envolve ausência intencional por mais de trinta dias consecutivos. Inassiduidade habitual tem definição diferente.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um servidor se ausenta intencionalmente do serviço por mais de trinta dias consecutivos."
      },
      {
        "label": "Inassiduidade habitual",
        "article": "Lei 8.112/1990, art. 139",
        "studyCommand": "A lei distingue sessenta dias interpolados em doze meses de mais de trinta dias consecutivos com intenção de abandono.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Há sessenta dias de faltas injustificadas interpoladas em doze meses."
      },
      {
        "label": "PAD: comissão",
        "article": "Lei 8.112/1990, art. 149",
        "studyCommand": "A composição legal busca regularidade e imparcialidade. Impedimentos e requisitos do presidente devem ser observados.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma autoridade constitui comissão de processo administrativo disciplinar."
      },
      {
        "label": "PAD: prazo",
        "article": "Lei 8.112/1990, art. 152",
        "studyCommand": "Prazo de apuração não se confunde com prescrição da ação disciplinar. Eventuais consequências do excesso exigem análise própria.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma comissão inicia processo administrativo disciplinar sob a regra geral."
      },
      {
        "label": "Sindicância",
        "article": "Lei 8.112/1990, art. 145",
        "studyCommand": "Sanções mais graves exigem o procedimento adequado. A finalidade e o resultado possível orientam as garantias incidentes.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma sindicância apura irregularidade de menor gravidade."
      },
      {
        "label": "Vencimento e remuneração",
        "article": "Lei 8.112/1990, arts. 40 e 41",
        "studyCommand": "A distinção legal evita somar parcelas indevidas ou confundir base do cargo com total remuneratório. Parcelas indenizatórias possuem regime próprio.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um contracheque apresenta vencimento básico e vantagens pecuniárias permanentes."
      },
      {
        "label": "Férias",
        "article": "Lei 8.112/1990, art. 77",
        "studyCommand": "A regra geral é de trinta dias de férias, ressalvada legislação específica. O primeiro período aquisitivo tem exigência expressa.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um servidor ingressa em seu primeiro período aquisitivo de férias."
      }
    ],
    "confusionPairs": [
      "Cargo, emprego e função",
      "Provimento",
      "Posse",
      "Exercício"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "LOAS",
    "axis": "Previdenciário",
    "title": "Lei 8.742/1993 — LOAS",
    "sourceName": "Lei 8.742/1993 — LOAS",
    "officialUrl": "https://www.planalto.gov.br/ccivil_03/leis/l8742.htm",
    "priority": "ALTÍSSIMA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "O BPC é assistencial e não exige contribuições previdenciárias prévias.",
      "O requisito etário do BPC ao idoso é de 65 anos.",
      "O impedimento de longo prazo considerado pela LOAS deve produzir efeitos pelo prazo mínimo de dois anos.",
      "O parâmetro legal de renda per capita de um quarto do mínimo convive com outros elementos e hipóteses legais de avaliação."
    ],
    "articleFocus": [
      {
        "label": "BPC: natureza",
        "article": "Lei 8.742/1993, art. 20",
        "studyCommand": "O benefício protege pessoa idosa ou com deficiência que atenda aos requisitos. Ser operacionalizado pelo INSS não o torna previdenciário.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um cidadão sem contribuições procura proteção assistencial e confunde BPC com aposentadoria."
      },
      {
        "label": "BPC: idade",
        "article": "Lei 8.742/1993, art. 20",
        "studyCommand": "O conceito geral de pessoa idosa não altera a idade específica do BPC. A modalidade por deficiência possui critérios diferentes e não exige 65 anos.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa sem deficiência tem 64 anos e busca o BPC pela condição de idosa."
      },
      {
        "label": "BPC: deficiência",
        "article": "Lei 8.742/1993, art. 20, §§ 2º e 10",
        "studyCommand": "A avaliação considera impedimentos físicos, mentais, intelectuais ou sensoriais em interação com barreiras. Deficiência não é sinônimo automático de incapacidade civil.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma avaliação verifica impedimento e barreiras que restringem a participação social."
      },
      {
        "label": "BPC: critério econômico",
        "article": "Lei 8.742/1993, art. 20, §§ 3º, 11 e 11-A",
        "studyCommand": "Evite extremos: nem substitua automaticamente um quarto por meio salário mínimo, nem ignore os meios legais de avaliação da vulnerabilidade e a jurisprudência.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma equipe aplica a LOAS sem converter possibilidades de ampliação em regra universal."
      },
      {
        "label": "BPC: grupo familiar",
        "article": "Lei 8.742/1993, art. 20, § 1º",
        "studyCommand": "A LOAS enumera relações familiares e exige coabitação. Um primo não é incluído apenas por compartilhar a residência.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um requerente mora com sua esposa e um primo e o INSS precisa definir o grupo familiar legal."
      },
      {
        "label": "BPC: benefício de outro familiar",
        "article": "Lei 8.742/1993, art. 20, § 14",
        "studyCommand": "A exclusão tem hipóteses expressas relacionadas ao titular e ao valor. Não generalize a qualquer renda nem imponha limite de um BPC por família.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Outro integrante elegível da família recebe benefício de até um salário mínimo nas condições da exclusão legal."
      },
      {
        "label": "BPC: abono e pensão",
        "article": "Lei 8.742/1993, arts. 20 e 21",
        "studyCommand": "O caráter assistencial e pessoal distingue o BPC dos benefícios previdenciários. Valores vencidos e não pagos têm tratamento próprio, sem criação de pensão.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma família pergunta se o BPC gera décimo terceiro e pensão após a morte do titular."
      },
      {
        "label": "BPC e trabalho remunerado",
        "article": "Lei 8.742/1993, art. 21-A",
        "studyCommand": "Suspensão não equivale a cessação definitiva em todo caso. Cessada a atividade, a LOAS disciplina possível continuidade, observados os requisitos.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa com deficiência que recebe BPC inicia atividade remunerada, fora da exceção de aprendizagem."
      },
      {
        "label": "BPC e aprendizagem",
        "article": "Lei 8.742/1993, art. 21-A, § 2º",
        "studyCommand": "A LOAS prevê exceção específica de aprendizagem com limite de dois anos. Não a estenda a trabalho comum ou a duração ilimitada.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa com deficiência beneficiária do BPC é contratada como aprendiz."
      },
      {
        "label": "Auxílio-inclusão: valor",
        "article": "Lei 8.742/1993, art. 26-B",
        "studyCommand": "O benefício busca apoiar a inclusão laboral e tem requisitos próprios. A referência do valor é metade do BPC.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa atende aos requisitos do auxílio-inclusão."
      },
      {
        "label": "Auxílio-inclusão: remuneração",
        "article": "Lei 8.742/1993, art. 26-A",
        "studyCommand": "Além da remuneração, há exigências de vínculo previdenciário, cadastro, CPF e histórico de BPC, entre outras. O benefício não é renda universal para qualquer trabalhador com deficiência.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa com deficiência moderada ou grave atende aos requisitos históricos e cadastrais e inicia atividade remunerada."
      },
      {
        "label": "Auxílio-inclusão: acumulação",
        "article": "Lei 8.742/1993, art. 26-C",
        "studyCommand": "A LOAS veda acumulação com BPC, prestações previdenciárias especificadas e seguro-desemprego. Não confunda a referência histórica ao BPC com pagamento simultâneo.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa pretende acumular o auxílio-inclusão com o próprio BPC integral."
      },
      {
        "label": "BPC: atualização cadastral",
        "article": "Lei 8.742/1993, art. 20, § 12",
        "studyCommand": "A inscrição cadastral é necessária, mas não suficiente. A operacionalização deve respeitar notificação, prazos e regras atuais, inclusive exceções quando existentes.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma família mantém cadastro desatualizado e pretende dispensar os requisitos cadastrais do benefício."
      },
      {
        "label": "Assistência: direito social",
        "article": "Lei 8.742/1993, arts. 1º e 4º",
        "studyCommand": "A proteção não contributiva deve respeitar dignidade, autonomia e igualdade de acesso. Condicionamentos pessoais ou vexatórios contrariam seus fundamentos.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um servidor condiciona orientação assistencial a agradecimento público ao gestor."
      }
    ],
    "confusionPairs": [
      "BPC: natureza",
      "BPC: idade",
      "BPC: deficiência",
      "BPC: critério econômico"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "LC142",
    "axis": "Previdenciário",
    "title": "Lei Complementar 142/2013",
    "sourceName": "Lei Complementar 142/2013",
    "officialUrl": "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp142.htm",
    "priority": "ALTA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "A regra de tempo prevê 25 anos de contribuição para homem e vinte para mulher, no grau grave.",
      "O tempo previsto é de 24 anos para mulher e 29 para homem.",
      "O tempo previsto é de 33 anos para homem e 28 para mulher.",
      "A regra exige 55 anos de idade e quinze de contribuição, com deficiência durante igual período, independentemente do grau."
    ],
    "articleFocus": [
      {
        "label": "Pessoa com deficiência: grau grave",
        "article": "LC 142/2013, art. 3º, I",
        "studyCommand": "Os tempos variam conforme grau e sexo. É necessário comprovar o período na condição e cumprir os demais requisitos, sem confundir com aposentadoria por incapacidade.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um homem tem reconhecido grau grave de deficiência durante todo o período contributivo exigido."
      },
      {
        "label": "Pessoa com deficiência: grau moderado",
        "article": "LC 142/2013, art. 3º, II",
        "studyCommand": "Memorize o par 29/24 para grau moderado e distinga dos pares 25/20 e 33/28. A avaliação do grau tem procedimento próprio.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma mulher possui deficiência moderada reconhecida durante todo o período exigido."
      },
      {
        "label": "Pessoa com deficiência: grau leve",
        "article": "LC 142/2013, art. 3º, III",
        "studyCommand": "A deficiência leve também tem regra diferenciada. O BPC não é requisito da aposentadoria contributiva da pessoa com deficiência.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um homem comprova deficiência leve no período contributivo exigido."
      },
      {
        "label": "Pessoa com deficiência: idade",
        "article": "LC 142/2013, art. 3º, IV",
        "studyCommand": "Para o homem, a idade é de 60 anos. Os quinze anos devem ser cumpridos na condição de pessoa com deficiência, além dos demais requisitos.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma mulher pretende a modalidade por idade da aposentadoria da pessoa com deficiência."
      },
      {
        "label": "Deficiência e incapacidade",
        "article": "LC 142/2013, arts. 2º e 3º",
        "studyCommand": "A LC 142 trata de critérios diferenciados de aposentadoria contributiva. Não a confunda com benefício por incapacidade ou com assistência de baixa renda.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma trabalhadora com deficiência exerce normalmente atividade remunerada."
      }
    ],
    "confusionPairs": [
      "Pessoa com deficiência: grau grave",
      "Pessoa com deficiência: grau moderado",
      "Pessoa com deficiência: grau leve",
      "Pessoa com deficiência: idade"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "L7070",
    "axis": "Previdenciário",
    "title": "Lei 7.070/1982 — talidomida",
    "sourceName": "Lei 7.070/1982 — talidomida",
    "officialUrl": "https://www.planalto.gov.br/ccivil_03/leis/1980-1988/l7070.htm",
    "priority": "ALTA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "A lei prevê pensão especial mensal, vitalícia e intransferível, atendidos os pressupostos.",
      "A pensão especial pode acumular com rendimentos do trabalho, nos termos da lei."
    ],
    "articleFocus": [
      {
        "label": "Talidomida: natureza",
        "article": "Lei 7.070/1982, art. 1º",
        "studyCommand": "A prestação especial não se confunde com aposentadoria contributiva. Suas condições, cálculo e possibilidades de acumulação decorrem da lei própria.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa com deficiência decorrente da síndrome da talidomida requer a prestação legal específica."
      },
      {
        "label": "Talidomida: acumulação",
        "article": "Lei 7.070/1982, art. 3º, § 1º",
        "studyCommand": "A lei ressalva rendimentos e benefícios relacionados à capacidade laboral. Não transporte automaticamente regras de inacumulabilidade de outras pensões especiais.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma titular da pensão por talidomida também exerce atividade remunerada."
      }
    ],
    "confusionPairs": [
      "Talidomida: natureza",
      "Talidomida: acumulação"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "L7986",
    "axis": "Previdenciário",
    "title": "Lei 7986 — seringueiros",
    "sourceName": "Lei 7986 — seringueiros",
    "officialUrl": "https://www.planalto.gov.br/ccivil_03/leis/l7986.htm",
    "priority": "ALTA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "A pensão mensal vitalícia corresponde a dois salários mínimos.",
      "A transferência aos dependentes exige comprovação do estado de carência nos termos legais."
    ],
    "articleFocus": [
      {
        "label": "Seringueiros: valor legal",
        "article": "Lei 7.986/1989, art. 1º",
        "studyCommand": "O benefício protege o grupo histórico descrito na lei e no art. 54 do ADCT. Não abrange indistintamente todo trabalhador contemporâneo dos seringais.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um trabalhador preenche as condições históricas de recrutamento e trabalho nos seringais durante a Segunda Guerra e a exigência de necessidade."
      },
      {
        "label": "Seringueiros: dependentes",
        "article": "Lei 7.986/1989, art. 2º",
        "studyCommand": "Nesse contexto, carência significa situação de necessidade, não período contributivo mínimo. A lei tem disciplina especial de transferência.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um titular da pensão especial dos seringueiros falece."
      }
    ],
    "confusionPairs": [
      "Seringueiros: valor legal",
      "Seringueiros: dependentes"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "L8059",
    "axis": "Previdenciário",
    "title": "Lei 8059 — ex-combatentes",
    "sourceName": "Lei 8059 — ex-combatentes",
    "officialUrl": "https://www.planalto.gov.br/ccivil_03/leis/l8059.htm",
    "priority": "ALTA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "A referência legal é a pensão militar deixada por segundo-tenente das Forças Armadas.",
      "A lei veda acumulação com rendimentos dos cofres públicos, ressalvados benefícios previdenciários, e permite opção."
    ],
    "articleFocus": [
      {
        "label": "Ex-combatente: referência",
        "article": "Lei 8.059/1990, art. 3º",
        "studyCommand": "A prestação decorre de regime especial. Não use a fórmula geral de pensão por morte do RGPS sem observar a lei própria.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um caso preenche os requisitos da pensão especial de ex-combatente da Segunda Guerra."
      },
      {
        "label": "Ex-combatente: rendimentos públicos",
        "article": "Lei 8.059/1990, art. 4º",
        "studyCommand": "A exceção para benefícios previdenciários não equivale a permissão para acumular qualquer remuneração pública. Observe as condições da lei.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um titular da pensão especial passa a receber remuneração de cargo público."
      }
    ],
    "confusionPairs": [
      "Ex-combatente: referência",
      "Ex-combatente: rendimentos públicos"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "L9422",
    "axis": "Previdenciário",
    "title": "Lei 9422 — Caruaru",
    "sourceName": "Lei 9422 — Caruaru",
    "officialUrl": "https://www.planalto.gov.br/ccivil_03/leis/l9422.htm",
    "priority": "ALTA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "A lei institui pensão especial aos dependentes das vítimas fatais abrangidas."
    ],
    "articleFocus": [
      {
        "label": "Hemodiálise de Caruaru",
        "article": "Lei 9.422/1996, arts. 1º e 2º",
        "studyCommand": "O evento, o grupo protegido e a condição de dependente são específicos. Não generalize a prestação excepcional a toda doença renal.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma família apresenta caso de vítima fatal de hepatite tóxica por hemodiálise em Caruaru no evento contemplado pela lei."
      }
    ],
    "confusionPairs": [
      "Hemodiálise de Caruaru"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "L9425",
    "axis": "Previdenciário",
    "title": "Lei 9425 — césio-137",
    "sourceName": "Lei 9425 — césio-137",
    "officialUrl": "https://www.planalto.gov.br/ccivil_03/leis/l9425.htm",
    "priority": "ALTA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "A lei prevê pensão vitalícia de natureza especial, com requisitos e valores próprios."
    ],
    "articleFocus": [
      {
        "label": "Césio 137",
        "article": "Lei 9.425/1996, arts. 1º a 3º",
        "studyCommand": "A pensão está vinculada ao acidente e às condições da lei específica. Não reproduza requisitos gerais do RGPS como se fossem universais.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa se enquadra nas condições legais de vítima do acidente com Césio 137 em Goiânia."
      }
    ],
    "confusionPairs": [
      "Césio 137"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "L9784",
    "axis": "Conhecimentos básicos",
    "title": "Lei 9784 — processo administrativo",
    "sourceName": "Lei 9784 — processo administrativo",
    "officialUrl": "https://www.planalto.gov.br/ccivil_03/leis/l9784.htm",
    "priority": "ALTA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "A competência é irrenunciável, ressalvadas delegação e avocação legalmente admitidas.",
      "O ato de delegação e sua revogação devem ser publicados no meio oficial.",
      "A avocação é excepcional e temporária, por motivos relevantes devidamente justificados.",
      "Está impedido de atuar no processo."
    ],
    "articleFocus": [
      {
        "label": "Competência administrativa",
        "article": "Lei 9.784/1999, arts. 11 a 15",
        "studyCommand": "A lei prevê limites: edição de atos normativos, decisão de recursos e matérias de competência exclusiva não podem ser delegadas.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma autoridade pretende transferir atribuição administrativa."
      },
      {
        "label": "Delegação: publicidade",
        "article": "Lei 9.784/1999, art. 14",
        "studyCommand": "A delegação especifica matérias, poderes, limites e outros elementos. Não transfere a titularidade de modo definitivo.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma autoridade delega competência a outra."
      },
      {
        "label": "Avocação",
        "article": "Lei 9.784/1999, art. 15",
        "studyCommand": "Não confunda avocação com delegação. A excepcionalidade e a motivação limitam a concentração da competência.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um superior deseja assumir competência de órgão hierarquicamente inferior."
      },
      {
        "label": "Impedimento",
        "article": "Lei 9.784/1999, art. 18",
        "studyCommand": "Interesse direto ou indireto é hipótese de impedimento. Amizade íntima e inimizade notória se relacionam à suspeição.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Servidor tem interesse direto na matéria do processo que deveria analisar."
      },
      {
        "label": "Suspeição",
        "article": "Lei 9.784/1999, art. 20",
        "studyCommand": "Suspeição e impedimento têm hipóteses e disciplina distintas. O vínculo de amizade íntima ou inimizade notória é previsto expressamente.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma autoridade possui amizade íntima com interessado em processo."
      },
      {
        "label": "Motivação",
        "article": "Lei 9.784/1999, art. 50",
        "studyCommand": "Motivação permite compreender e controlar a decisão. A publicidade do resultado não substitui a fundamentação exigida.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma decisão administrativa nega direito ao interessado."
      },
      {
        "label": "Anulação e revogação",
        "article": "Lei 9.784/1999, art. 53",
        "studyCommand": "A distinção é central na autotutela. A revogação não corrige vício de legalidade; a anulação não é escolha de conveniência.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "A administração identifica ato ilegal e, em outro processo, ato válido que se tornou inconveniente."
      },
      {
        "label": "Decadência geral administrativa",
        "article": "Lei 9.784/1999, art. 54",
        "studyCommand": "A questão exclui regime especial. Benefícios previdenciários têm previsão própria no art. 103-A da Lei 8.213.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um ato administrativo federal favorável não está sujeito a prazo especial e não há má-fé."
      },
      {
        "label": "Convalidação",
        "article": "Lei 9.784/1999, art. 55",
        "studyCommand": "O instituto preserva atos com defeitos sanáveis quando atendidos os requisitos. Não significa perdão genérico de ilegalidades.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um ato apresenta defeito sanável, sem lesão ao interesse público nem prejuízo a terceiros."
      },
      {
        "label": "Dever de decidir",
        "article": "Lei 9.784/1999, arts. 48 e 49",
        "studyCommand": "O prazo se refere ao momento posterior à conclusão da instrução na regra geral. Não o confunda com prazo específico de benefício ou acordo judicial.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "A instrução de processo administrativo foi concluída e não há prazo especial."
      },
      {
        "label": "Recurso: prazo geral",
        "article": "Lei 9.784/1999, art. 59",
        "studyCommand": "A ressalva de prazo específico é essencial. O sistema também estuda o rito previdenciário próprio, que não deve ser confundido com a regra geral.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um ato sujeito apenas à Lei 9.784 não tem prazo recursal específico."
      },
      {
        "label": "Recurso: agravamento",
        "article": "Lei 9.784/1999, art. 64, parágrafo único",
        "studyCommand": "A participação prévia protege contraditório e ampla defesa diante da possibilidade de agravamento.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "O órgão recursal considera decisão que pode agravar a situação do recorrente."
      }
    ],
    "confusionPairs": [
      "Competência administrativa",
      "Delegação: publicidade",
      "Avocação",
      "Impedimento"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "L8429",
    "axis": "Conhecimentos básicos",
    "title": "Lei 8429 — improbidade administrativa",
    "sourceName": "Lei 8429 — improbidade administrativa",
    "officialUrl": "https://www.planalto.gov.br/ccivil_03/leis/l8429.htm",
    "priority": "ALTA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "A configuração de improbidade exige conduta dolosa tipificada, nos termos da lei atual.",
      "A lei pode alcançá-lo no que couber."
    ],
    "articleFocus": [
      {
        "label": "Improbidade: dolo",
        "article": "Lei 8.429/1992, art. 1º, §§ 1º a 3º",
        "studyCommand": "A reforma pela Lei 14.230/2021 exige atenção ao elemento subjetivo e à tipicidade. Irregularidade, ilegalidade e improbidade não são sinônimos automáticos.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um material antigo afirma que toda ilegalidade culposa é improbidade sob o regime atual."
      },
      {
        "label": "Improbidade: terceiro",
        "article": "Lei 8.429/1992, art. 3º",
        "studyCommand": "A participação dolosa é relevante. Não mantenha o antigo enunciado que equipara genericamente concurso culposo e doloso após a reforma.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um particular induz ou concorre dolosamente para ato de improbidade."
      }
    ],
    "confusionPairs": [
      "Improbidade: dolo",
      "Improbidade: terceiro"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "L9796",
    "axis": "Previdenciário",
    "title": "Lei 9796 — compensação previdenciária",
    "sourceName": "Lei 9796 — compensação previdenciária",
    "officialUrl": "https://www.planalto.gov.br/ccivil_03/leis/l9796.htm",
    "priority": "ALTA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "A compensação financeira ocorre entre os regimes, segundo a legislação.",
      "O regime que concede e paga a aposentadoria é o instituidor para a compensação."
    ],
    "articleFocus": [
      {
        "label": "Compensação previdenciária",
        "article": "Lei 9.796/1999, arts. 1º a 3º",
        "studyCommand": "O regime de origem e o instituidor possuem papéis próprios. O acerto financeiro entre regimes não é resgate da contribuição pelo beneficiário.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "O RGPS certifica tempo aproveitado em aposentadoria concedida por RPPS."
      },
      {
        "label": "Regime instituidor",
        "article": "Lei 9.796/1999, art. 2º",
        "studyCommand": "O regime de origem registra o tempo anteriormente contribuído; o instituidor concede o benefício utilizando a contagem recíproca.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma servidora leva tempo do RGPS ao RPPS, que concede sua aposentadoria."
      }
    ],
    "confusionPairs": [
      "Compensação previdenciária",
      "Regime instituidor"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "L10559",
    "axis": "Previdenciário",
    "title": "Lei 10.559/2002 — anistiado político",
    "sourceName": "Lei 10.559/2002 — anistiado político",
    "officialUrl": "https://www.planalto.gov.br/ccivil_03/leis/2002/l10559.htm",
    "priority": "ALTA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "A reparação pode ocorrer em prestação única ou mensal, permanente e continuada, conforme os requisitos.",
      "A lei assegura contagem do tempo de afastamento para os efeitos previstos, sem exigir contribuição previdenciária do período nos termos legais."
    ],
    "articleFocus": [
      {
        "label": "Anistia: reparação",
        "article": "Lei 10.559/2002, art. 1º, II",
        "studyCommand": "A lei distingue modalidades de reparação e suas bases. Não confunda prestação mensal de reparação com aposentadoria contributiva comum.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um processo reconhece a condição de anistiado político com direito à reparação econômica."
      },
      {
        "label": "Anistia: tempo de afastamento",
        "article": "Lei 10.559/2002, art. 1º, III",
        "studyCommand": "A garantia está ligada ao reconhecimento e às condições da anistia. Não se aplica a qualquer interrupção voluntária do trabalho.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa reconhecida como anistiada ficou afastada da atividade por punição exclusivamente política."
      }
    ],
    "confusionPairs": [
      "Anistia: reparação",
      "Anistia: tempo de afastamento"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "L11520",
    "axis": "Previdenciário",
    "title": "Lei 11.520/2007 — hanseníase, texto atualizado",
    "sourceName": "Lei 11.520/2007 — hanseníase, texto atualizado",
    "officialUrl": "https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2007/lei/l11520.htm",
    "priority": "ALTA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "A legislação atual deve ser consultada, pois ampliou a proteção para hipóteses de filhos separados em razão do isolamento compulsório.",
      "A pensão tem natureza indenizatória e não depende de carência contributiva do RGPS."
    ],
    "articleFocus": [
      {
        "label": "Hanseníase: grupos protegidos",
        "article": "Lei 11.520/2007, art. 1º, com alterações",
        "studyCommand": "A Lei 14.736/2023 alterou o regime. É necessário verificar o enquadramento histórico e a regulamentação, evitando restringir a análise ao texto original de 2007.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma análise usa apenas o texto antigo e desconsidera as alterações relativas a filhos separados dos pais."
      },
      {
        "label": "Hanseníase: contribuição",
        "article": "Lei 11.520/2007, art. 1º",
        "studyCommand": "A condição histórica e os requisitos da legislação especial substituem a lógica de carência própria de benefícios contributivos; a prova do enquadramento permanece necessária.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma vítima abrangida pelo regime de isolamento compulsório requer a pensão especial."
      }
    ],
    "confusionPairs": [
      "Hanseníase: grupos protegidos",
      "Hanseníase: contribuição"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "L15156",
    "axis": "Previdenciário",
    "title": "Lei 15.156/2025 — síndrome congênita do vírus Zika",
    "sourceName": "Lei 15.156/2025 — síndrome congênita do vírus Zika",
    "officialUrl": "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15156.htm",
    "priority": "ALTA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "A lei prevê pensão especial mensal e vitalícia equivalente ao maior salário de benefício do RGPS.",
      "A lei prevê abono anual para a titular da pensão especial.",
      "A lei prevê expressamente possibilidade de acumulação dessa pensão com o BPC.",
      "A lei prevê prorrogação do salário-maternidade por sessenta dias nessa hipótese."
    ],
    "articleFocus": [
      {
        "label": "Zika: atualização legislativa",
        "article": "Lei 15.156/2025, art. 2º",
        "studyCommand": "A norma de 2025 impede reproduzir sem atualização todos os parâmetros de questões baseadas apenas na Lei 13.985/2020. O enquadramento deve usar a lei indicada no item.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa com deficiência permanente decorrente de síndrome congênita associada ao Zika analisa a lei de 2025."
      },
      {
        "label": "Zika: abono anual",
        "article": "Lei 15.156/2025, art. 2º, § 7º",
        "studyCommand": "O regime dessa pensão não se confunde com o BPC. A previsão expressa do abono é relevante para comparar prestações.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma titular recebe a pensão especial instituída pela Lei 15.156/2025."
      },
      {
        "label": "Zika: acumulação com BPC",
        "article": "Lei 15.156/2025, art. 2º, § 4º",
        "studyCommand": "A hipótese é uma autorização legal específica. Não use a regra geral do BPC para apagar a exceção nem dispense seus requisitos de elegibilidade.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa atende às condições da pensão por Zika de 2025 e também às do BPC."
      },
      {
        "label": "Zika: prorrogação do salário-maternidade",
        "article": "Lei 15.156/2025, art. 6º",
        "studyCommand": "Trata-se de acréscimo especial ao período protegido, inclusive com disposição própria para adoção ou guarda judicial nas condições legais.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Há nascimento de criança com deficiência permanente decorrente da síndrome congênita associada ao Zika."
      }
    ],
    "confusionPairs": [
      "Zika: atualização legislativa",
      "Zika: abono anual",
      "Zika: acumulação com BPC",
      "Zika: prorrogação do salário-maternidade"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "MATERNIDADE",
    "axis": "Previdenciário",
    "title": "INSS — salário-maternidade: carência dispensada, qualidade mantida",
    "sourceName": "INSS — salário-maternidade: carência dispensada, qualidade mantida",
    "officialUrl": "https://www.gov.br/inss/pt-br/direitos-e-deveres/salario-maternidade/salario-maternidade",
    "priority": "ALTA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "A orientação atual dispensa carência em todas as categorias, mantendo a exigência de qualidade de segurado."
    ],
    "articleFocus": [
      {
        "label": "Salário-maternidade: carência atual",
        "article": "ADIs 2.110 e 2.111; IN PRES/INSS 188/2025",
        "studyCommand": "O INSS registra a isenção de carência para todas as categorias em cumprimento às decisões do STF. Gabaritos antigos com dez contribuições não devem ser usados como regra atual.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma contribuinte individual, em caso submetido à orientação administrativa atual, pede salário-maternidade."
      }
    ],
    "confusionPairs": [
      "Salário-maternidade: carência atual"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "CP",
    "axis": "Previdenciário",
    "title": "Código Penal — arts. 168-A e 337-A",
    "sourceName": "Código Penal — arts. 168-A e 337-A",
    "officialUrl": "https://www.planalto.gov.br/ccivil_03/decreto-lei/del2848compilado.htm",
    "priority": "ALTA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "A conduta pode caracterizar apropriação indébita previdenciária, presentes os elementos do tipo.",
      "A conduta pode configurar sonegação de contribuição previdenciária.",
      "A conduta pode configurar inserção de dados falsos em sistema de informações."
    ],
    "articleFocus": [
      {
        "label": "Apropriação indébita previdenciária",
        "article": "Código Penal, art. 168-A",
        "studyCommand": "O núcleo é deixar de repassar contribuições recolhidas, observada a análise dos elementos e das hipóteses legais de extinção ou redução da pena.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um responsável deixa de repassar contribuições recolhidas dos contribuintes, no prazo e na forma legal."
      },
      {
        "label": "Sonegação de contribuição",
        "article": "Código Penal, art. 337-A",
        "studyCommand": "Supressão ou redução mediante as condutas descritas no tipo difere da falta de repasse do que foi recolhido. Não dispense os requisitos penais do caso.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma empresa omite segurados na folha com o fim de suprimir contribuição previdenciária."
      },
      {
        "label": "Dados falsos em sistema",
        "article": "Código Penal, art. 313-A",
        "studyCommand": "Ter acesso legítimo não autoriza adulteração. O tipo exige finalidade específica e conduta descrita na lei.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Servidor autorizado insere dados falsos em sistema público para obter vantagem indevida."
      }
    ],
    "confusionPairs": [
      "Apropriação indébita previdenciária",
      "Sonegação de contribuição",
      "Dados falsos em sistema"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "RFB",
    "axis": "Previdenciário",
    "title": "Lei 11.457/2007 — administração tributária federal",
    "sourceName": "Lei 11.457/2007 — administração tributária federal",
    "officialUrl": "https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2007/lei/l11457.htm",
    "priority": "ALTA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "As atribuições tributárias previstas na lei são da Receita Federal do Brasil, distinguindo-se da gestão de benefícios do INSS."
    ],
    "articleFocus": [
      {
        "label": "Competências de arrecadação",
        "article": "Lei 11.457/2007, art. 2º",
        "studyCommand": "A reorganização de 2007 concentrou atribuições tributárias na Receita. O INSS mantém competências de reconhecimento e manutenção de direitos dentro de sua esfera.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma orientação atribui ao INSS toda fiscalização e cobrança das contribuições previdenciárias."
      }
    ],
    "confusionPairs": [
      "Competências de arrecadação"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "DEFESO",
    "axis": "Previdenciário",
    "title": "MTE — seguro-desemprego do pescador artesanal",
    "sourceName": "MTE — seguro-desemprego do pescador artesanal",
    "officialUrl": "https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/acoes-e-programas/programas-projetos-acoes-obras-e-atividades/seguro-desemprego-do-pescador-artesanal",
    "priority": "ALTA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "O seguro-defeso busca garantir renda ao pescador elegível durante a restrição legal de pesca.",
      "A orientação atual aponta a gestão pelo Ministério do Trabalho e Emprego e canais como Carteira de Trabalho Digital e Emprega Brasil.",
      "O valor mensal legal é de um salário mínimo."
    ],
    "articleFocus": [
      {
        "label": "Seguro-defeso: finalidade",
        "article": "Lei 10.779/2003 e orientação atual do MTE",
        "studyCommand": "A proteção exige enquadramento profissional e condições legais. Defeso não se confunde com desemprego voluntário ou aposentadoria.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um pescador artesanal interrompe a atividade no período de proteção reprodutiva da espécie."
      },
      {
        "label": "Seguro-defeso: gestão atual",
        "article": "Página oficial do Seguro-Desemprego do Pescador Artesanal, MTE",
        "studyCommand": "A página oficial registra a transferência de gestão em 2025. A tramitação de períodos anteriores e regras de transição devem ser conferidas, sem transportar o fluxo de 2022 para todo pedido atual.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um pescador consulta os canais atuais para um novo requerimento de seguro-defeso."
      },
      {
        "label": "Seguro-defeso: valor",
        "article": "Lei 10.779/2003, art. 1º",
        "studyCommand": "O parâmetro é um salário mínimo mensal, e a quantidade de parcelas depende do período e das regras aplicáveis. Evite memorizar valores nominais antigos.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um pescador cumpre os requisitos para receber parcela do seguro-defeso."
      }
    ],
    "confusionPairs": [
      "Seguro-defeso: finalidade",
      "Seguro-defeso: gestão atual",
      "Seguro-defeso: valor"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "IN128",
    "axis": "Previdenciário",
    "title": "INSS — Instrução Normativa 128/2022 e alterações",
    "sourceName": "INSS — Instrução Normativa 128/2022 e alterações",
    "officialUrl": "https://www.gov.br/inss/pt-br/centrais-de-conteudo/legislacao/instrucao-normativa/2022",
    "priority": "ALTA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "A norma administrativa deve ser interpretada conforme a legislação superior, sem criar exigência incompatível.",
      "A instrução deve permitir saneamento e cumprimento de exigências na forma legal, com informação clara ao interessado.",
      "O reconhecimento deve examinar o benefício mais vantajoso e a opção do interessado nos termos normativos.",
      "O Conselho de Recursos da Previdência Social exerce a função recursal administrativa nas hipóteses de sua competência."
    ],
    "articleFocus": [
      {
        "label": "Normas do INSS: hierarquia",
        "article": "IN PRES/INSS 128/2022 e alterações",
        "studyCommand": "A IN organiza procedimentos e aplicação das normas. Deve ser lida de forma consolidada e em conjunto com leis, regulamento e decisões vinculantes.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma instrução interna aparenta contrariar requisito definido em lei."
      },
      {
        "label": "Exigência documental",
        "article": "IN PRES/INSS 128/2022: processo administrativo previdenciário",
        "studyCommand": "O dever de instrução convive com o dever de cooperação do requerente. A exigência precisa ser pertinente, clara e fundamentada, com observância dos prazos do procedimento.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um requerimento apresenta documentação insuficiente para a análise de fato relevante."
      },
      {
        "label": "Melhor benefício",
        "article": "IN PRES/INSS 128/2022, disposições sobre reconhecimento de direitos",
        "studyCommand": "A atuação administrativa deve orientar e reconhecer direitos conforme os fatos comprovados, respeitando requisitos e manifestação do interessado quando exigida.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "A análise identifica mais de uma hipótese de benefício possível para o segurado."
      },
      {
        "label": "Recurso administrativo previdenciário",
        "article": "RPS, art. 305; disciplina recursal do CRPS",
        "studyCommand": "O Conselho não se confunde com agência do INSS nem com órgão judicial. Cabimento, prazo e efeitos devem seguir a disciplina recursal vigente.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um segurado discorda de decisão do INSS e deseja usar a via administrativa."
      }
    ],
    "confusionPairs": [
      "Normas do INSS: hierarquia",
      "Exigência documental",
      "Melhor benefício",
      "Recurso administrativo previdenciário"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "ATENDIMENTO",
    "axis": "Previdenciário",
    "title": "Lei 13.460/2017 — direitos do usuário de serviços públicos",
    "sourceName": "Lei 13.460/2017 — direitos do usuário de serviços públicos",
    "officialUrl": "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/lei/l13460.htm",
    "priority": "ALTA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "A prestação adequada envolve respeito, acessibilidade e linguagem compreensível, favorecendo acesso efetivo a direitos.",
      "A ordem e as prioridades devem seguir critérios legais, com igualdade de tratamento.",
      "A prevenção exige examinar organização, condições de trabalho e adequação ergonômica."
    ],
    "articleFocus": [
      {
        "label": "Servidor e desenvolvimento social",
        "article": "Lei 13.460/2017, arts. 4º e 5º",
        "studyCommand": "O papel social se concretiza no atendimento adequado e na redução de barreiras, sem dispensar os requisitos legais de concessão.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um cidadão tem dificuldade para compreender a exigência e precisa de orientação acessível."
      },
      {
        "label": "Igualdade no atendimento",
        "article": "Lei 13.460/2017, art. 5º",
        "studyCommand": "A impessoalidade convive com prioridades legais. Igualdade não significa ignorar deficiência, idade e outras condições protegidas.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma chefia pede prioridade informal para conhecidos, fora das hipóteses legais."
      },
      {
        "label": "Qualidade de vida e organização do trabalho",
        "article": "NR-17: ergonomia e organização do trabalho",
        "studyCommand": "O tema envolve condições físicas e organização do trabalho. A abordagem deve evitar culpar individualmente o trabalhador e considerar medidas compatíveis com a atividade.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma equipe passa longos períodos em atendimento digital e relata sobrecarga."
      }
    ],
    "confusionPairs": [
      "Servidor e desenvolvimento social",
      "Igualdade no atendimento",
      "Qualidade de vida e organização do trabalho"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "D1171",
    "axis": "Conhecimentos básicos",
    "title": "Decreto 1.171/1994 — Ética do servidor",
    "sourceName": "Decreto 1.171/1994 — Ética do servidor",
    "officialUrl": "https://www.planalto.gov.br/ccivil_03/decreto/d1171.htm",
    "priority": "ALTA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "O elemento ético não pode ser desprezado, devendo ser considerada a distinção entre honesto e desonesto.",
      "A destinação filantrópica não torna lícita a exigência de vantagem vinculada à função.",
      "Fatos da vida privada podem repercutir no bom conceito na vida funcional conforme o código.",
      "A demora injustificada contraria o dever ético de atendimento adequado."
    ],
    "articleFocus": [
      {
        "label": "Legalidade e ética",
        "article": "Decreto 1.171/1994, anexo, I e II",
        "studyCommand": "O código amplia a análise para além de legal e ilegal. Moralidade e finalidade pública integram o comportamento exigido.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma conduta formalmente autorizada é analisada quanto à finalidade e à honestidade."
      },
      {
        "label": "Finalidade filantrópica",
        "article": "Decreto 1.171/1994, anexo, XV, g",
        "studyCommand": "O vício está na exigência de vantagem pelo desempenho da missão. Não depende de retenção do valor para proveito pessoal.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um servidor exige valor de particular para praticar ato de ofício e doa integralmente o dinheiro a entidade beneficente."
      },
      {
        "label": "Vida privada e conceito funcional",
        "article": "Decreto 1.171/1994, anexo, VI",
        "studyCommand": "A previsão não autoriza invasão irrestrita da intimidade. Ela afasta apenas a tese de desconexão absoluta entre conduta e conceito profissional.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um servidor sustenta que toda conduta fora do expediente é indiferente à ética funcional."
      },
      {
        "label": "Demora no atendimento",
        "article": "Decreto 1.171/1994, anexo, X",
        "studyCommand": "Eficiência e respeito ao usuário exigem evitar obstáculos e atrasos injustificados. A análise considera condições reais e conduta do agente.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um servidor permite deliberadamente espera desnecessária para dificultar o exercício de direito do usuário."
      },
      {
        "label": "Informação e verdade",
        "article": "Decreto 1.171/1994, anexo, VIII",
        "studyCommand": "Dever de verdade não elimina sigilo legítimo. Evite tanto mentira por conveniência quanto divulgação indevida de informação protegida.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um servidor pretende omitir a verdade de assunto não sigiloso apenas para evitar crítica ao órgão."
      },
      {
        "label": "Zelo e aperfeiçoamento",
        "article": "Decreto 1.171/1994, anexo, XIV",
        "studyCommand": "O zelo inclui preparo técnico e observância de regras aplicáveis. A memória de procedimentos antigos não substitui a atualização.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um servidor precisa atualizar procedimentos para prestar atendimento correto."
      },
      {
        "label": "Facilidades pessoais",
        "article": "Decreto 1.171/1994, anexo, XV, a",
        "studyCommand": "O favorecimento pode ocorrer sem dinheiro. A posição funcional deve servir ao interesse público, não a vantagens particulares.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um servidor usa o cargo para obter facilidades para amigo."
      },
      {
        "label": "Sanção ética",
        "article": "Decreto 1.171/1994, anexo, XXII",
        "studyCommand": "A atuação ética não se confunde com o processo disciplinar ou penal. Outras providências podem ser encaminhadas à autoridade competente.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma comissão de ética decide aplicar a pena prevista em seu código."
      },
      {
        "label": "Conceito amplo de servidor para ética",
        "article": "Decreto 1.171/1994, anexo, XXIV",
        "studyCommand": "O código adota definição funcional ampla. O enquadramento deve considerar o exercício de atribuições no âmbito abrangido.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma pessoa presta serviço temporário ou sem remuneração a órgão público nas condições do código."
      }
    ],
    "confusionPairs": [
      "Legalidade e ética",
      "Finalidade filantrópica",
      "Vida privada e conceito funcional",
      "Demora no atendimento"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "D6029",
    "axis": "Conhecimentos básicos",
    "title": "Decreto 6.029/2007 — Sistema de Gestão da Ética",
    "sourceName": "Decreto 6.029/2007 — Sistema de Gestão da Ética",
    "officialUrl": "https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2007/decreto/d6029.htm",
    "priority": "ALTA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "A comissão possui sete brasileiros com os requisitos legais, designados para mandatos de três anos, permitida uma recondução.",
      "A comissão tem três membros titulares e três suplentes, conforme os requisitos do decreto.",
      "Pode provocar a atuação da comissão, nos termos do decreto.",
      "A comissão pode recomendar abertura de procedimento à autoridade competente, conforme a gravidade."
    ],
    "articleFocus": [
      {
        "label": "Comissão de Ética Pública",
        "article": "Decreto 6.029/2007, art. 3º",
        "studyCommand": "Não confunda a Comissão de Ética Pública com comissões de ética dos órgãos, que possuem outra composição.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma questão trata da composição da Comissão de Ética Pública."
      },
      {
        "label": "Comissão de ética do órgão",
        "article": "Decreto 6.029/2007, art. 5º",
        "studyCommand": "A estrutura do órgão difere da Comissão de Ética Pública. Os requisitos de escolha e mandatos devem observar o decreto.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um órgão constitui sua comissão de ética."
      },
      {
        "label": "Provocação da apuração ética",
        "article": "Decreto 6.029/2007, art. 11",
        "studyCommand": "O decreto admite provocação por cidadãos, agentes, pessoas jurídicas privadas, associações e entidades de classe. A apuração segue garantias e procedimento.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma associação tem notícia de possível infração ética de agente público."
      },
      {
        "label": "Encaminhamento de irregularidade",
        "article": "Decreto 6.029/2007, art. 12",
        "studyCommand": "A esfera ética pode encaminhar fatos para outras providências. A competência para cada sanção continua pertencendo ao órgão legalmente responsável.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "A instrução ética identifica fatos que podem exigir processo disciplinar."
      }
    ],
    "confusionPairs": [
      "Comissão de Ética Pública",
      "Comissão de ética do órgão",
      "Provocação da apuração ética",
      "Encaminhamento de irregularidade"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  },
  {
    "id": "DL200",
    "axis": "Conhecimentos básicos",
    "title": "Decreto-Lei 200/1967 — administração federal",
    "sourceName": "Decreto-Lei 200/1967 — administração federal",
    "officialUrl": "https://www.planalto.gov.br/ccivil_03/decreto-lei/del0200.htm",
    "priority": "ALTA",
    "whyItMatters": "Fundamento do programa de referência de 2022. Leia o texto atualizado e as condições de aplicação.",
    "mustKnow": [
      "Departamentos internos ilustram desconcentração; autarquia com personalidade própria ilustra descentralização.",
      "A vinculação não cria a mesma hierarquia interna existente entre órgãos da mesma pessoa jurídica.",
      "A situação pode representar exercício do poder de polícia administrativa.",
      "O primeiro caso é excesso de poder e o segundo, desvio de finalidade."
    ],
    "articleFocus": [
      {
        "label": "Descentralização e desconcentração",
        "article": "Decreto-Lei 200/1967, art. 4º; organização administrativa",
        "studyCommand": "A chave é distinguir distribuição interna de competências e atribuição a outra pessoa jurídica. Não confunda órgão e entidade.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um ministério cria departamentos internos e, em outro caso, a lei cria uma autarquia."
      },
      {
        "label": "Vinculação e hierarquia",
        "article": "Decreto-Lei 200/1967, arts. 19 a 26",
        "studyCommand": "Há supervisão e controles previstos em lei, mas não subordinação hierárquica comum entre pessoas jurídicas distintas.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma autarquia está vinculada a ministério para supervisão finalística."
      },
      {
        "label": "Poder de polícia",
        "article": "CTN, art. 78",
        "studyCommand": "O conceito envolve condicionamento de direitos e atividades por interesse público. Polícia administrativa e polícia judiciária têm finalidades distintas.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Uma autoridade limita atividade privada em benefício de interesse público nas condições legais."
      },
      {
        "label": "Excesso e desvio de poder",
        "article": "Princípios administrativos; Lei 4.717/1965, art. 2º",
        "studyCommand": "Excesso se liga ao limite de competência; desvio, à finalidade. Ambos são espécies de abuso e sujeitam o ato a controle.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um agente ultrapassa sua competência; outro atua dentro dela para favorecer amigo, contrariando a finalidade legal."
      },
      {
        "label": "Serviço público e concessão",
        "article": "Lei 8.987/1995, art. 2º, II",
        "studyCommand": "Concessão delega prestação, com regulação e controle. Não elimina a titularidade e a responsabilidade institucional do poder concedente.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "O poder concedente delega serviço por licitação a empresa que o executará por sua conta e risco, por prazo determinado."
      },
      {
        "label": "Controle judicial",
        "article": "CF, art. 5º, XXXV; Lei 9.784/1999",
        "studyCommand": "Mérito legítimo e ilegalidade não se confundem. A margem de escolha existe dentro do ordenamento.",
        "bankTrap": "Não confundir a regra com as exceções.",
        "activeRecall": "Um ato discricionário é acusado de desvio de finalidade."
      }
    ],
    "confusionPairs": [
      "Descentralização e desconcentração",
      "Vinculação e hierarquia",
      "Poder de polícia",
      "Excesso e desvio de poder"
    ],
    "studyUse": "Leia, resolva uma questão e revise o fundamento após conferir o gabarito."
  }
];
