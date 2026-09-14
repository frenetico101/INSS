# INSS — Técnico do Seguro Social

Sistema completo de estudo com **387 questões-base**, **1.161 versões comentadas** nos padrões Cebraspe, FCC e FGV, **12 simulados**, sete disciplinas, revisões, flashcards, notas, mapas mentais e planejamento.

Pesquisa de referência concluída em **09/09/2026**. Empacotamento em **10/09/2026**. Cebraspe, FCC e FGV são hipóteses de preparação; não há banca futura confirmada neste material. Leia `docs/PESQUISA-INSS.html` para consultar o relatório completo e suas fontes.

## Filtro histórico Cebraspe (pré-edital, 14/09/2026)

O gerador aplica `config/cebraspe_frequency_filter.json` antes de criar o runtime. A análise comparou editais e provas do INSS/CESPE-Cebraspe e desativou de forma **reversível** apenas três núcleos autorais ligados a dois objetos do edital de 2022 que tiveram 0 incidências nas duas aplicações elegíveis de 2022: `Servidor e desenvolvimento social`, `Igualdade no atendimento` e `Qualidade de vida e organização do trabalho`. O conteúdo-fonte permanece em `scripts/authoring/`; portanto, quando sair um novo edital, qualquer tópico reinserido pode ser reativado sem perda do material. Assuntos específicos como as pensões/indenizações especiais foram mantidos porque houve cobrança real, inclusive de todos os oito subitens na reaplicação de Guarulhos.


## Começar a estudar

1. Extraia **todo o ZIP** para uma pasta.
2. Tenha Python 3.10 ou superior instalado (recomendado: 3.12).
3. No Windows, abra `INICIAR.bat`. No macOS/Linux, execute `python3 iniciar.py`.
4. O navegador abrirá `http://127.0.0.1:8080`. Clique em **Começar neste dispositivo**.

A pasta `dist` já contém a aplicação compilada. Para estudar localmente, não é necessário instalar Node, configurar banco de dados ou informar chave de IA. Não abra `dist/index.html` diretamente por duplo clique: use o iniciador.

O progresso local fica neste navegador e nesta origem. Use **Exportar backup** na página inicial para guardar uma cópia. Trocar de navegador, apagar dados de navegação ou mudar a porta altera o local de armazenamento. Para encerrar o servidor, pressione Ctrl+C na janela do iniciador.

Se a porta estiver ocupada, use `python iniciar.py --port 8081`. Para iniciar sem abrir o navegador automaticamente: `python iniciar.py --no-browser`.

## O que está incluído

- 387 núcleos, cada um com três versões vinculadas; comparação liberada após responder ou entregar o simulado.
- Cebraspe: quatro simulados de 120 itens, 50 básicos + 70 específicos, 210 minutos e pontuação +1/−1/0.
- FCC: quatro simulados pedagógicos de 60 itens A–E e 240 minutos.
- FGV: quatro simulados pedagógicos de 70 itens A–E e 210 minutos, incluindo afirmativas e sequências V/F.
- FCC e FGV: +1 por acerto, zero por erro ou em branco, como medida pedagógica. As matrizes não representam edital futuro.
- Busca, calendário, notas, caderno de erros, revisão espaçada, flashcards, mapas mentais e exportação/importação de progresso.
- Conteúdo de Português, Ética, Constitucional, Administrativo, Informática, Lógica e Previdenciário.
- Laboratório de redação removido. Correspondências oficiais permanecem em Português porque integram o programa objetivo de referência.

Cada simulado usa núcleos distintos. Há repetição entre cadernos diferentes. As questões são autorais; não se apresentam como questões oficiais das organizadoras.

## Contas e sincronização — opcionais

Para usar contas em PostgreSQL/Supabase:

1. Instale as dependências: `python -m pip install -r requirements.txt`.
2. Execute `database/schema.sql` no banco desejado. O esquema é aditivo e não apaga tabelas antigas.
3. Copie `.env.example` para `.env`.
4. Preencha `DATABASE_URL` com a conexão PostgreSQL e `APP_SECRET` com um segredo próprio. Gere-o com `python -c "import secrets; print(secrets.token_urlsafe(48))"`.
5. Reinicie o iniciador e utilize o formulário de cadastro/entrada.

As tabelas de questões e progresso têm prefixo `inss_`. A tabela `usuarios` pode ser reutilizada para manter contas existentes. O progresso antigo de outro concurso não é importado automaticamente. `ADMIN_USERS` aceita uma lista de usuários administradores separados por vírgula; deixe vazio para não promover contas.

Nenhuma credencial privada está incluída. Não publique `.env` no GitHub. Configuração de contas não é necessária para usar o banco fixo no modo local.

## Assistente de IA — opcional

Preencha `OPENAI_API_KEY` e, se necessário, `OPENAI_MODEL` no servidor. A reserva Groq é opcional, por `GROQ_API_KEY` e `GROQ_MODEL`. O uso está sujeito à disponibilidade e cobrança da conta configurada. As chaves não são incorporadas ao JavaScript do navegador.

A IA pode explicar, sugerir revisões, gerar flashcards e produzir um trio adicional no padrão das três bancas. Questões geradas sob demanda são provisórias e não substituem o banco fixo. O assistente fica oculto durante a execução de simulados com gabarito bloqueado.

O backend também preserva funções de produção de material e extração de PDF. A interface de estudo incluída usa principalmente o conteúdo fixo, que funciona sem esses serviços.

## Desenvolver e compilar

Requisitos: Node **22.x** e Python **3.12** para o backend.

```bash
npm ci
npm run lint
npm run validate:questions
npm run build
```

Para desenvolvimento:

```bash
python iniciar.py --port 8000 --no-browser
npm run dev
```

O Vite atende na porta 3000 e encaminha `/api` para a 8000. Para usar somente o frontend, basta `npm run dev`; o modo local continua disponível.

O comando `npm run generate:content` recompõe o banco e os resumos a partir de `scripts/authoring/`. Depois, rode as validações e o build. Não é necessário executar esse gerador para começar a estudar.

## GitHub e Vercel

O projeto contém `vercel.json`, `api/index.py` e `.python-version` com Python 3.12. Ao importar o repositório, use o framework Vite, comando `npm run build` e saída `dist`. Mantenha Node 22.x. Configure as variáveis de servidor no ambiente da Vercel caso queira contas e IA.

O rewrite `/api/cloud` aponta para `/api/index`. O catálogo usado pela API está em `api/inss_catalog.json` e deve permanecer no repositório. Nenhum deploy foi realizado durante a preparação deste pacote.

## Arquivos de pesquisa e banco

- `docs/PESQUISA-INSS.html`: relatório de pesquisa para abrir no navegador ou imprimir.
- `docs/PESQUISA-INSS.md`: versão editável do relatório.
- `docs/fontes.json`: catálogo de fontes.
- `docs/matriz-conteudo.csv`: núcleo, disciplina, assunto, fundamento e links.
- `docs/banco-questoes.json`: banco completo com três versões por núcleo.
- `docs/simulados.json`: composição dos 12 simulados.
- `docs/VALIDACAO.md`: verificações efetuadas e seus limites.

O programa de 2022 orienta esta preparação. Um futuro edital pode alterar escolaridade, conteúdo, banca, formato, etapas e critérios. As fontes e datas permitem revisar o material sem tratar hipóteses como fatos confirmados.
