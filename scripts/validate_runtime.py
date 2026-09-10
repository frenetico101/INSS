"""Smoke local da API e do iniciador. Não conecta a banco nem consome IA."""
from pathlib import Path
import http.client
import json
import re
import secrets
import sys
import threading
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import api.index as api
import iniciar

assert len(api.INSS_CATALOG['subjects']) == 7
assert sum(map(len, api.INSS_EDITAL_STRUCTURE.values())) == 390
assert api.find_related_edital_items('Período de graça', 'PREVIDENCIARIO')
try:
    api.normalize_user_progress({'contestId': 'outro'})
    raise AssertionError('Aceitou progresso de outro concurso')
except ValueError:
    pass
assert api.normalize_user_progress({'contestId': 'INSS_TSS', 'version': 1})['version'] == 4

with patch.object(api, 'APP_SECRET', secrets.token_urlsafe(48)):
    token = api.create_token(1, 'teste-local', False)
    assert api.verify_token(token)['uid'] == 1
    body, signature = token.split('.')
    changed = ('A' if signature[0] != 'A' else 'B') + signature[1:]
    try:
        api.verify_token(body + '.' + changed)
        raise AssertionError('Aceitou token alterado')
    except PermissionError:
        pass
    with patch.object(api, 'TOKEN_TTL_SECONDS', -5):
        expired = api.create_token(1, 'teste-local', False)
    try:
        api.verify_token(expired)
        raise AssertionError('Aceitou token expirado')
    except PermissionError:
        pass
stored = api.hash_password('Senha-local-9384')
assert api.verify_password('Senha-local-9384', stored)
assert not api.verify_password('Senha-errada-9384', stored)

sample = {'resposta': 'Exemplo de resposta sem chamada externa.'}
with patch.object(api, '_call_ai_structured', return_value=(sample, 0, 'mock', 'mock', False, '')) as mocked:
    assert api.call_ai_assistant('teste')[0] == sample
    schema = mocked.call_args.args[2]['properties']['questoes_treino']['items']
    assert schema['properties']['banca']['enum'] == ['CEBRASPE', 'FCC', 'FGV']
    assert 'CERTO' in schema['properties']['resposta_correta']['enum']
    assert 'ERRADO' in schema['properties']['resposta_correta']['enum']

server = iniciar.ThreadingHTTPServer(('127.0.0.1', 0), iniciar.route)
thread = threading.Thread(target=server.serve_forever, daemon=True)
thread.start()

def request(path, data=None):
    connection = http.client.HTTPConnection('127.0.0.1', server.server_port, timeout=8)
    connection.request('GET' if data is None else 'POST', path, body=json.dumps(data) if data else None, headers={'Content-Type': 'application/json'})
    response = connection.getresponse()
    status, content_type, body = response.status, response.getheader('Content-Type', ''), response.read()
    connection.close()
    return status, content_type, body

try:
    status, kind, home = request('/')
    assert status == 200 and 'text/html' in kind and b'T' in home
    assets = re.findall(rb'(?:src|href)="(/assets/[^" ]+)"', home)
    assert assets
    for asset in assets:
        assert request(asset.decode())[0] == 200
    status, _, report = request('/pesquisa.html')
    assert status == 200 and '1.170'.encode() in report and b'Cat' in report
    assert request('/icon.svg')[0] == 200
    with patch.object(api, 'DB_URL', ''), patch.object(api, 'APP_SECRET', ''), patch.object(api.psycopg2, 'connect', side_effect=AssertionError('Conexão externa proibida neste teste')):
        status, _, body = request('/api/cloud?action=health')
        assert status == 200 and json.loads(body)['configured'] is False
        status, _, body = request('/api/cloud', {'action': 'login', 'login': 'teste-local', 'senha': 'Senha-local-9384'})
        assert status == 500 and json.loads(body)['success'] is False
    with patch.object(iniciar, 'ApiHandler', None):
        status, _, body = request('/api/cloud?action=health')
        assert status == 503 and json.loads(body)['success'] is False
finally:
    server.shutdown()
    server.server_close()
    thread.join(timeout=5)

print('OK: catálogo, progresso, senhas, tokens, contrato IA simulado, HTML, assets, relatório e API opcional.')
