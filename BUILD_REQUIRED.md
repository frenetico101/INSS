# Build / validação

Após qualquer mudança no conteúdo, execute:

```bash
npm ci
python3 scripts/generate_inss.py
python3 scripts/render_research.py
npm run lint
npm run validate:questions
npm run build
python3 scripts/validate_runtime.py
```

O filtro é aplicado antes da geração e não destrói os núcleos autorais originais.
