SOURCES = {}
def source(code, title, url, kind='Legislação federal'):
    SOURCES[code] = dict(id=code,title=title,url=url,kind=kind,checkedAt='2026-09-09')

source('EDITAL','INSS — Edital de abertura 2022, Técnico do Seguro Social','https://cdn.cebraspe.org.br/concursos/inss_22/arquivos/ED_1_INSS_22_ABERTURA.PDF','Edital histórico')
source('CF','Constituição Federal de 1988','https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm')
source('EC103','Emenda Constitucional 103/2019','https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc103.htm')
for code,n in [('L8212','8212'),('L8213','8213'),('L8112','8112')]:
    source(code,'Lei '+n[:1]+'.'+n[1:]+'/1991' if code!='L8112' else 'Lei 8.112/1990','https://www.planalto.gov.br/ccivil_03/leis/l'+n+'cons.htm')
source('RPS','Decreto 3.048/1999 — Regulamento da Previdência Social','https://www.planalto.gov.br/ccivil_03/decreto/d3048.htm')
source('LOAS','Lei 8.742/1993 — LOAS','https://www.planalto.gov.br/ccivil_03/leis/l8742.htm')
source('LC142','Lei Complementar 142/2013','https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp142.htm')
source('L7070','Lei 7.070/1982 — talidomida','https://www.planalto.gov.br/ccivil_03/leis/1980-1988/l7070.htm')
for code,num,title in [('L7986','7986','seringueiros'),('L8059','8059','ex-combatentes'),('L9422','9422','Caruaru'),('L9425','9425','césio-137'),('L9784','9784','processo administrativo'),('L8429','8429','improbidade administrativa'),('L9796','9796','compensação previdenciária')]:
    source(code,'Lei '+num+' — '+title,'https://www.planalto.gov.br/ccivil_03/leis/l'+num+'.htm')
source('L10559','Lei 10.559/2002 — anistiado político','https://www.planalto.gov.br/ccivil_03/leis/2002/l10559.htm')
source('L11520','Lei 11.520/2007 — hanseníase, texto atualizado','https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2007/lei/l11520.htm')
source('L15156','Lei 15.156/2025 — síndrome congênita do vírus Zika','https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15156.htm')
source('MATERNIDADE','INSS — salário-maternidade: carência dispensada, qualidade mantida','https://www.gov.br/inss/pt-br/direitos-e-deveres/salario-maternidade/salario-maternidade','Orientação oficial atualizada')
source('CP','Código Penal — arts. 168-A e 337-A','https://www.planalto.gov.br/ccivil_03/decreto-lei/del2848compilado.htm')
source('RFB','Lei 11.457/2007 — administração tributária federal','https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2007/lei/l11457.htm')
source('DEFESO','MTE — seguro-desemprego do pescador artesanal','https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/acoes-e-programas/programas-projetos-acoes-obras-e-atividades/seguro-desemprego-do-pescador-artesanal','Orientação oficial atualizada')
source('L10779','Lei 10.779/2003 — seguro-defeso','https://www.planalto.gov.br/ccivil_03/leis/2003/l10.779.htm')
source('IN128','INSS — Instrução Normativa 128/2022 e alterações','https://www.gov.br/inss/pt-br/centrais-de-conteudo/legislacao/instrucao-normativa/2022','Normas administrativas')
source('IN2026','INSS — alterações normativas de 2026','https://www.gov.br/inss/pt-br/centrais-de-conteudo/legislacao/instrucao-normativa/2026','Normas administrativas')
source('HISTORIA','INSS — história da Previdência Social','https://www.gov.br/inss/pt-br/acesso-a-informacao/institucional/institucional','História institucional')
source('ATENDIMENTO','Lei 13.460/2017 — direitos do usuário de serviços públicos','https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2017/lei/l13460.htm')
source('NR17','MTE — Norma Regulamentadora 17: Ergonomia','https://www.gov.br/trabalho-e-emprego/pt-br/acesso-a-informacao/participacao-social/conselhos-e-orgaos-colegiados/comissao-tripartite-partitaria-permanente/normas-regulamentadora/normas-regulamentadoras-vigentes/norma-regulamentadora-no-17-nr-17','Norma técnica')
source('D1171','Decreto 1.171/1994 — Ética do servidor','https://www.planalto.gov.br/ccivil_03/decreto/d1171.htm')
source('D6029','Decreto 6.029/2007 — Sistema de Gestão da Ética','https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2007/decreto/d6029.htm')
source('DL200','Decreto-Lei 200/1967 — administração federal','https://www.planalto.gov.br/ccivil_03/decreto-lei/del0200.htm')
source('CTN','Código Tributário Nacional — poder de polícia','https://www.planalto.gov.br/ccivil_03/leis/l5172compilado.htm')
source('L8987','Lei 8.987/1995 — serviços públicos','https://www.planalto.gov.br/ccivil_03/leis/l8987cons.htm')
source('L4717','Lei 4.717/1965 — elementos do ato administrativo','https://www.planalto.gov.br/ccivil_03/leis/l4717.htm')
source('PORTUGUES','Programa de Português do edital de 2022; exemplos e análises autorais','https://cdn.cebraspe.org.br/concursos/inss_22/arquivos/ED_1_INSS_22_ABERTURA.PDF','Escopo e análise linguística autoral')
source('CERT','CERT.br — Cartilha de Segurança para Internet e fascículos','https://cartilha.cert.br/fasciculos/','Documentação técnica')
source('LIBRE','LibreOffice — Ajuda oficial em português','https://help.libreoffice.org/latest/pt-BR/text/shared/main0108.html','Documentação técnica')
source('MS','Microsoft — atalhos de teclado no Windows','https://support.microsoft.com/pt-br/accessibility/windows/keyboard-shortcuts-in-windows','Documentação técnica')
source('RLM','Programa de raciocínio lógico de 2022; demonstrações matemáticas autorais','https://cdn.cebraspe.org.br/concursos/inss_22/arquivos/ED_1_INSS_22_ABERTURA.PDF','Escopo e demonstração autoral')

CATEGORIES = {
 'PORTUGUES': ('Língua Portuguesa',14),
 'ETICA': ('Ética no Serviço Público',6),
 'DIREITO_CONSTITUCIONAL': ('Noções de Direito Constitucional',7),
 'DIREITO_ADMINISTRATIVO': ('Noções de Direito Administrativo',7),
 'INFORMATICA': ('Noções de Informática',4),
 'RACIOCINIO_LOGICO': ('Raciocínio Lógico',4),
 'PREVIDENCIARIO': ('Seguridade Social e Legislação Previdenciária',58),
}

source('MPS15','Ministério da Previdência — gestação de alto risco, atualização de 2026','https://www.gov.br/previdencia/pt-br/noticias/2026/agosto/gestacao-de-alto-risco-e-incluida-na-lista-de-doencas-que-garantem-beneficios-previdenciarios-sem-a-exigencia-de-carencia-minima','Orientação oficial atualizada')
source('LC150','LC 150/2015 — trabalho doméstico','https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp150.htm')
source('MANUAL','Manual de Redação da Presidência — correspondências oficiais','https://www4.planalto.gov.br/centrodeestudos/assuntos/manual-de-redacao-da-presidencia-da-republica/manual-de-redacao.pdf','Manual oficial')
source('EDGE','Microsoft — navegação InPrivate','https://support.microsoft.com/pt-br/microsoft-edge/navegar-inprivate-no-microsoft-edge-cd2c9a48-0bc4-b98e-5e46-ac40c84e27e2','Documentação técnica')
