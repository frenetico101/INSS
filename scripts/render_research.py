"""Converte o relatório controlado para HTML autossuficiente, sem dependências."""
from pathlib import Path
import html
import json
import re

ROOT = Path(__file__).resolve().parents[1]


def inline(text):
    text = html.escape(text)
    text = re.sub(r'`([^`]+)`', r'<code>\1</code>', text)
    text = re.sub(r'\*\*([^*]+)\*\*', r'<strong>\1</strong>', text)
    text = re.sub(r'\[([^\]]+)\]\((https://[^ )]+)\)', r'<a href="\2" target="_blank" rel="noopener noreferrer">\1</a>', text)
    return text


lines = (ROOT / 'docs/PESQUISA-INSS.md').read_text(encoding='utf-8').splitlines()
blocks, toc = [], []
i = 0
while i < len(lines):
    line = lines[i].strip()
    if not line:
        i += 1
        continue
    if line.startswith('#'):
        depth = len(line) - len(line.lstrip('#'))
        title = line[depth:].strip()
        anchor = 'sec-' + str(i)
        blocks.append(f'<h{depth} id="{anchor}">{inline(title)}</h{depth}>')
        if depth == 2:
            toc.append(f'<a href="#{anchor}">{inline(title)}</a>')
        i += 1
    elif line.startswith('|'):
        rows = []
        while i < len(lines) and lines[i].strip().startswith('|'):
            cells = [c.strip() for c in lines[i].strip().strip('|').split('|')]
            if not all(re.fullmatch(r':?-+:?', c) for c in cells):
                rows.append(cells)
            i += 1
        head = ''.join('<th scope="col">' + inline(c) + '</th>' for c in rows[0])
        body = ''.join('<tr>' + ''.join('<td>' + inline(c) + '</td>' for c in row) + '</tr>' for row in rows[1:])
        blocks.append(f'<div class="table-wrap"><table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></div>')
    elif re.match(r'^(\d+\. |[-*] )', line):
        ordered = bool(re.match(r'^\d+\.', line))
        tag = 'ol' if ordered else 'ul'
        items = []
        while i < len(lines) and re.match(r'^(\d+\. |[-*] )', lines[i].strip()):
            items.append('<li>' + inline(re.sub(r'^(\d+\. |[-*] )', '', lines[i].strip())) + '</li>')
            i += 1
        blocks.append('<' + tag + '>' + ''.join(items) + '</' + tag + '>')
    else:
        paragraph = []
        while i < len(lines) and lines[i].strip() and not re.match(r'^(#|\||\d+\. |[-*] )', lines[i].strip()):
            paragraph.append(lines[i].strip())
            i += 1
        blocks.append('<p>' + inline(' '.join(paragraph)) + '</p>')

sources = json.loads((ROOT / 'docs/fontes.json').read_text())
source_rows = ''.join(f'<tr><td><code>{html.escape(s["id"])}</code></td><td><a href="{html.escape(s["url"], quote=True)}" target="_blank" rel="noopener noreferrer">{html.escape(s["title"])}</a></td><td>{html.escape(s["kind"])}</td></tr>' for s in sources)
blocks.append('<h2 id="catalogo">Catálogo de fontes</h2><p>Referências das questões e dos resumos. A ligação de cada núcleo está no arquivo matriz-conteudo.csv.</p><div class="table-wrap"><table><thead><tr><th>Código</th><th>Documento</th><th>Tipo</th></tr></thead><tbody>' + source_rows + '</tbody></table></div>')
css = '''
:root{color-scheme:light;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#172b43;background:#edf2f7}
*{box-sizing:border-box}body{margin:0}header{background:#0c2444;color:#fff;padding:40px max(24px,calc((100vw - 1000px)/2))}header small{letter-spacing:.18em;color:#8fdaef;font-weight:700}header p{color:#c7daed;margin-bottom:0}main{max-width:1048px;margin:0 auto;background:white;padding:36px 48px 64px}h1{font-size:2.35rem;line-height:1.2}h2{font-size:1.5rem;margin-top:2.4em;padding-top:1em;border-top:2px solid #d6e7f3;scroll-margin-top:20px}h3{font-size:1.2rem;margin-top:2em}p,li{font-size:1rem;line-height:1.78}li{margin-bottom:.6em}a{color:#0b579b;text-underline-offset:3px;overflow-wrap:anywhere}code{font-size:.87em;background:#eff4f8;padding:2px 5px;border-radius:4px;overflow-wrap:anywhere}nav{border:1px solid #d9e5ed;background:#f5f9fc;padding:24px;border-radius:12px;display:grid;gap:10px;margin:24px 0 40px}nav strong{margin-bottom:8px}.table-wrap{overflow-x:auto;margin:24px 0}table{border-collapse:collapse;width:100%;font-size:.92rem;line-height:1.55}th,td{text-align:left;border:1px solid #d7e2eb;padding:12px 14px;vertical-align:top}th{background:#133a63;color:white}tbody tr:nth-child(even){background:#f5f8fb}footer{margin-top:40px;padding-top:20px;border-top:1px solid #dde6ed;font-size:.85rem;color:#526a80}@media(max-width:700px){main{padding:24px 20px 40px}h1{font-size:1.9rem}th,td{min-width:150px;padding:10px}.table-wrap{margin-right:-6px}}@media print{body{background:white}header{padding:10px 0;background:white;color:#172b43}header small,header p{color:#526a80}main{max-width:none;padding:0}nav{display:none}h2,h3{break-after:avoid}tr{break-inside:avoid}.table-wrap{overflow:visible}th{background:#e8eff5;color:#172b43}a{color:inherit}header,footer{break-inside:avoid}}
'''
page = '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="Pesquisa de preparação para Técnico do INSS, fontes, programa, três bancas e método de elaboração de 1.161 versões comentadas."><title>Pesquisa INSS — Técnico do Seguro Social</title><style>' + css + '</style></head><body><header><small>CADERNO DE PESQUISA · SETEMBRO 2026</small><p>INSS · Técnico do Seguro Social · Referências, decisões e método</p></header><main><nav aria-label="Índice"><strong>Conteúdo do relatório</strong>' + ''.join(toc) + '<a href="#catalogo">Catálogo de fontes</a></nav>' + '\n'.join(blocks) + '<footer>Material de estudo independente. Pesquisa-base encerrada em 09/09/2026; filtro histórico Cebraspe aplicado em 14/09/2026. O próximo edital prevalece sobre esta preparação.</footer></main></body></html>'
(ROOT / 'docs/PESQUISA-INSS.html').write_text(page, encoding='utf-8')
(ROOT / 'public/pesquisa.html').write_text(page, encoding='utf-8')
print(f'Relatório HTML gerado: {len(sources)} fontes, {len(toc)} seções.')
