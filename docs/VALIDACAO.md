# Validação do pacote INSS

Execução final: **10/09/2026**. Banco: **390 núcleos / 1.170 versões / 12 simulados**.

| Verificação | Resultado |
|---|---|
| TypeScript — `npm run lint` | Aprovado, sem erros de tipos |
| Banco — `npm run validate:questions` | Aprovado: IDs, três bancas por núcleo, gabaritos, opções, fontes e matrizes |
| Build — `npm run build` | Aprovado; versão pronta gravada em `dist` |
| Pontuação | Acertos, erros, brancos, resposta booleana falsa e duplicidade conferidos |
| Cebraspe | +1 / −1 / 0; 50 básicos + 70 específicos; mínimos históricos conferidos |
| FCC / FGV | A–E, +1 / 0 / 0, matrizes pedagógicas de 60 e 70 itens |
| Regeneração | Executada duas vezes com comparação de SHA-256; conteúdo idêntico |
| Python | Compilação de sintaxe e importação da API aprovadas |
| Dependências Python | `requirements.txt` instalado com sucesso |
| API e iniciador | `python3 scripts/validate_runtime.py` aprovado |
| Cache | `node scripts/validate_service_worker.mjs` aprovado |
| Conteúdo anterior | Varredura de código, dados e telas sem referências ao concurso anterior |
| Credenciais | Nenhuma chave privada ou conexão autenticada incorporada ao pacote |
| Esquema SQL | Aditivo, sem comandos DROP; tabelas INSS separadas |

O teste de runtime verifica o catálogo de sete disciplinas, rejeição de progresso de outro concurso, senha protegida, token válido/alterado/expirado, contrato de resposta de IA com provedor simulado e respostas HTTP locais. Também confere a disponibilidade do HTML, arquivos de entrada, ícone e relatório. A ausência de dependências/configuração da API produz uma resposta de indisponibilidade sem impedir o frontend local.

O teste de cache verifica que abrir o relatório não substitui a página inicial e que respostas de API não entram no armazenamento offline.

## Distribuição dos gabaritos

| Banca | Distribuição |
|---|---|
| Cebraspe | 206 Certo / 184 Errado |
| FCC | A: 74 · B: 79 · C: 70 · D: 85 · E: 82 |
| FGV | A: 76 · B: 71 · C: 85 · D: 79 · E: 79 |

A distribuição vem da permutação determinística. Não constitui regra para escolher uma resposta sem analisar o enunciado.

## Limites da verificação

Ambiente executado: Node 24.19.0, Python 3.12.14 e Vite 6.4.2. O projeto indica Node 22.x para a configuração de desenvolvimento/deploy descrita no README; essa versão específica não foi executada nesta sessão.

O build informa que os blocos de questões e do guia de estudo ultrapassam o limite de aviso de tamanho. O banco é carregado separadamente, e a compilação terminou com sucesso.

Não foram executados teste visual/interativo em navegador, conexão a PostgreSQL de produção, chamada a provedor real de IA nem deploy público. A integração com serviços opcionais depende das credenciais e do ambiente do proprietário.

A aprovação dos testes estruturais não equivale a auditoria jurídica independente de todas as questões. O relatório registra fontes, datas e o caráter autoral das versões; o próximo edital poderá exigir revisão do programa.

## Reproduzir

```bash
npm ci
npm run lint
npm run build
python -m pip install -r requirements.txt
python scripts/validate_runtime.py
node scripts/validate_service_worker.mjs
```

Para regenerar o conteúdo: `python scripts/generate_inss.py`. Para atualizar o HTML do relatório após editar o Markdown ou as fontes: `python scripts/render_research.py`. Em seguida, refaça o build.
