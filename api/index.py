from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, urljoin, urlparse
from urllib.request import Request, urlopen, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError, URLError
import base64
import difflib
import gzip
import hashlib
import hmac
import io
import ipaddress
import json
import math
import mimetypes
import os
import re
import time
import threading
import secrets
import socket
import unicodedata
from contextlib import contextmanager

import psycopg2



try:
    from api.inss_question_profile import (
        EMPIRICAL_PROFILE as INSS_EMPIRICAL_PROFILE,
        PROFILE_VERSION as INSS_PROFILE_VERSION,
        assess_generation_metadata,
        assess_inss_mcq,
        build_balanced_answer_plan,
        build_generation_prompt,
        build_item_mode_plan,
        build_question_schema,
        normalize_difficulty as normalize_inss_difficulty,
    )
except ImportError:  # Execução local direta de api/index.py.
    from inss_question_profile import (
        EMPIRICAL_PROFILE as INSS_EMPIRICAL_PROFILE,
        PROFILE_VERSION as INSS_PROFILE_VERSION,
        assess_generation_metadata,
        assess_inss_mcq,
        build_balanced_answer_plan,
        build_generation_prompt,
        build_item_mode_plan,
        build_question_schema,
        normalize_difficulty as normalize_inss_difficulty,
    )

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
with open(os.path.join(os.path.dirname(__file__), 'inss_catalog.json'), encoding='utf-8') as catalog_file:
    INSS_CATALOG = json.load(catalog_file)
LEGACY_QUESTION_PROFILE_VERSION = "inss_nivel_medio_legado_preservado_v1"

# Credenciais pertencem ao ambiente do servidor.
DB_URL = os.environ.get('DATABASE_URL', '').strip() or os.environ.get('SUPABASE_DB_URL', '').strip()
APP_SECRET = os.environ.get('APP_SECRET', '').strip()

# IA server-side: OpenAI é o provedor principal e Groq funciona como reserva.
# Nenhuma chave é incorporada ao pacote ou enviada ao Vite/React.
_OPENAI_ENV_KEY = os.environ.get("OPENAI_API_KEY", "").strip()
OPENAI_API_KEY = _OPENAI_ENV_KEY
OPENAI_KEY_SOURCE = 'environment' if OPENAI_API_KEY else 'missing'
OPENAI_MODEL = os.environ.get("OPENAI_MODEL", "gpt-5.4-mini").strip() or "gpt-5.4-mini"
OPENAI_ENDPOINT = os.environ.get(
    "OPENAI_ENDPOINT", "https://api.openai.com/v1/chat/completions"
).strip() or "https://api.openai.com/v1/chat/completions"


def _bounded_env_int(name, default, minimum, maximum):
    try:
        value = int(str(os.environ.get(name, default)).strip())
    except (TypeError, ValueError):
        value = int(default)
    return max(int(minimum), min(int(maximum), value))


# Para geração estruturada e bem especificada, raciocínio "none" reduz latência e
# evita consumir o orçamento de saída antes do JSON visível. Tudo pode ser
# ajustado pela Vercel sem nova alteração de código.
OPENAI_REASONING_DEFAULT = os.environ.get("OPENAI_REASONING_EFFORT", "none").strip().lower() or "none"
if OPENAI_REASONING_DEFAULT not in ("none", "low", "medium", "high", "xhigh"):
    OPENAI_REASONING_DEFAULT = "none"
OPENAI_MAX_ATTEMPTS = _bounded_env_int("OPENAI_MAX_ATTEMPTS", 2, 1, 3)
OPENAI_MAX_OUTPUT_TOKENS = _bounded_env_int("OPENAI_MAX_OUTPUT_TOKENS", 32000, 4000, 64000)
OPENAI_CORE_MAX_TOKENS = _bounded_env_int("OPENAI_CORE_MAX_TOKENS", 9000, 4000, OPENAI_MAX_OUTPUT_TOKENS)
OPENAI_PRACTICE_MAX_TOKENS = _bounded_env_int("OPENAI_PRACTICE_MAX_TOKENS", 6500, 3000, OPENAI_MAX_OUTPUT_TOKENS)
OPENAI_CORE_BUDGET_SECONDS = _bounded_env_int("OPENAI_CORE_BUDGET_SECONDS", 100, 45, 125)
OPENAI_PRACTICE_BUDGET_SECONDS = _bounded_env_int("OPENAI_PRACTICE_BUDGET_SECONDS", 85, 40, 110)


def _environment_groq_keys():
    values = []
    combined = os.environ.get("GROQ_API_KEYS", "")
    if combined:
        values.extend(re.split(r"[,;\n\r]+", combined))
    for name in ("GROQ_API_KEY", "GROQ_API_KEY_1", "GROQ_API_KEY_2", "GROQ_API_KEY_3"):
        values.append(os.environ.get(name, ""))
    return tuple(dict.fromkeys(str(value).strip() for value in values if str(value).strip()))


# As chaves Groq também ficam exclusivamente no ambiente do servidor.
GROQ_API_KEYS = _environment_groq_keys()
GROQ_MODEL = os.environ.get("GROQ_MODEL", "openai/gpt-oss-120b").strip() or "openai/gpt-oss-120b"
GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions"
GROQ_REASONING_DEFAULT = "medium"

_OPENAI_STATE_LOCK = threading.Lock()
_OPENAI_COOLDOWN_UNTIL = 0.0
_OPENAI_DISABLED_UNTIL = 0.0

# Roteador de credenciais: alterna a chave inicial a cada chamada e mantém
# cooldown independente quando a Groq retorna 429. Isso evita insistir em uma
# credencial temporariamente limitada e permite failover imediato para a próxima chave disponível.
_GROQ_KEY_LOCK = threading.Lock()
_GROQ_KEY_CURSOR = secrets.randbelow(len(GROQ_API_KEYS)) if GROQ_API_KEYS else 0
_GROQ_KEY_COOLDOWNS = {}
_GROQ_KEY_DISABLED_UNTIL = {}


# Proteção básica do endpoint público do assistente. É deliberadamente leve e só
# atua nas chamadas de IA, sem afetar o carregamento do sistema ou dos simulados.
_AI_RATE_LOCK = threading.Lock()
_AI_RATE_BUCKETS = {}
AI_REQUESTS_PER_MINUTE = 8
AI_REQUESTS_PER_DAY = 80
_AUTH_RATE_LOCK = threading.Lock()
_AUTH_RATE_BUCKETS = {}
AUTH_REQUESTS_PER_TEN_MINUTES = 18
PASSWORD_HASH_ITERATIONS = 600_000
ALLOWED_ORIGIN = os.environ.get("ALLOWED_ORIGIN", "*").strip() or "*"
ADMIN_USERS = {name.strip().lower() for name in os.environ.get('ADMIN_USERS', '').split(',') if name.strip()}
TOKEN_TTL_SECONDS = int(os.environ.get("TOKEN_TTL_SECONDS", str(7 * 24 * 60 * 60)))
LETTERS = ["A", "B", "C", "D", "E"]
MAX_EDITAL_PDF_BYTES = 45 * 1024 * 1024
MAX_EDITAL_PDF_UPLOAD_BYTES = 4_100_000
MAX_EDITAL_PROXY_CHUNK_BYTES = 1_400_000
MAX_EDITAL_LINK_HTML_BYTES = 2 * 1024 * 1024
MAX_EDITAL_PDF_PAGES = 180
MAX_EDITAL_PDF_TEXT_CHARS = 180_000
MAX_USER_PROGRESS_BYTES = 2_000_000


# As categorias abaixo permanecem intactas no banco legado, mas ficam totalmente
# isoladas da interface, estatísticas, busca, exportação e rotas administrativas.
EXCLUDED_CATEGORIES = (
    "conhecimentos específicos: pedagogia",
    "conhecimentos específicos: administração",
)

# Somente estes objetos de avaliação podem alimentar o banco público e o gerador.
INSS_EDITAL_STRUCTURE = INSS_CATALOG["structure"]


# Reserva opcional. O banco autoral estático funciona independentemente da API.
OFFICIAL_SPECIFIC_QUESTION_RESERVE = []


def get_official_specific_reserve(cursor_after=0, limit=None):
    """Retorna cópias seguras dos itens de reserva ainda não vistos pelo cursor."""
    available = [
        dict(question)
        for question in OFFICIAL_SPECIFIC_QUESTION_RESERVE
        if int(question["id"]) > int(cursor_after or 0)
    ]
    if limit is not None:
        return available[:max(0, int(limit))]
    return available


# Compatibilidade com nomes da estrutura antiga. O alias somente identifica o item;
# ele não autoriza conteúdo fora do objeto expresso no edital.
EDITAL_TOPIC_ALIASES = {}

# Conteúdos típicos de cargos superiores ou de outros cargos, bem como objetos que
FORBIDDEN_ADVANCED_MARKERS = []

PROFILE_SCHEMA_READY = False
USER_PROGRESS_SCHEMA_READY = False


def normalize_key(value):
    text = unicodedata.normalize("NFKD", str(value or ""))
    text = "".join(ch for ch in text if not unicodedata.combining(ch)).lower()
    text = re.sub(r"[^a-z0-9]+", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def normalize_text(value):
    """Normaliza textos para comparações sem acentos, caixa ou pontuação.

    Mantido como função explícita porque a Central de Estudos usa esse nome na
    seleção de itens correlatos do edital. Centralizar o alias evita NameError
    em produção e mantém o mesmo critério já usado por ``normalize_key``.
    """
    return normalize_key(value)


def find_related_edital_items(topic, subject_id="", limit=10):
    """Localiza itens correlatos sem misturar matérias diferentes do edital."""
    normalized_topic = normalize_text(topic)
    topic_tokens = {
        token for token in normalized_topic.split()
        if len(token) >= 4
    }
    subject_id = str(subject_id or "").strip().upper()

    def category_allowed(category):
        labels = {'PORTUGUES': 'Língua Portuguesa', 'ETICA': 'Ética no Serviço Público', 'DIREITO_CONSTITUCIONAL': 'Noções de Direito Constitucional', 'DIREITO_ADMINISTRATIVO': 'Noções de Direito Administrativo', 'INFORMATICA': 'Noções de Informática', 'RACIOCINIO_LOGICO': 'Raciocínio Lógico', 'PREVIDENCIARIO': 'Seguridade Social e Legislação Previdenciária'}
        return not subject_id or category == labels.get(subject_id)

    related = []
    for category, items in INSS_EDITAL_STRUCTURE.items():
        if not category_allowed(category):
            continue
        for item in items:
            normalized_item = normalize_text(item)
            if (
                normalized_topic in normalized_item
                or normalized_item in normalized_topic
                or any(token in normalized_item for token in topic_tokens)
            ):
                related.append(item)
                if len(related) >= max(1, int(limit or 10)):
                    return related
    return related


def _edital_topic_index():
    index = {}
    for category, topics in INSS_EDITAL_STRUCTURE.items():
        for position, topic in enumerate(topics, start=1):
            index[normalize_key(topic)] = {
                "categoria": category,
                "assunto": topic,
                "item_edital": f"INSS-referencia/{normalize_key(category)[:24]}/{position}",
            }
    for alias, canonical in EDITAL_TOPIC_ALIASES.items():
        canonical_key = normalize_key(canonical)
        if canonical_key in index:
            index[normalize_key(alias)] = index[canonical_key]
    return index


EDITAL_TOPIC_INDEX = _edital_topic_index()


def edital_profile(category, topic):
    profile = EDITAL_TOPIC_INDEX.get(normalize_key(topic))
    if not profile:
        return None
    category_key = normalize_key(category)
    canonical_category_key = normalize_key(profile["categoria"])
    # Categorias antigas aceitas somente quando o assunto tem alias expresso.
    compatible_old_categories = (
        "conhecimentos gerais lingua portuguesa",
        
        "conhecimentos gerais fundamentos e marcos normativos",
        "conhecimentos gerais programas e instrumentos",
    )
    if category_key != canonical_category_key and category_key not in compatible_old_categories:
        return None
    return profile


def question_level_assessment(
    statement,
    options,
    explanations,
    category,
    topic,
    stored_status="pendente",
    answer=None,
    quality_level="published",
):
    profile = edital_profile(category, topic)
    if not profile:
        return False, "fora_do_edital", None

    status = normalize_key(stored_status)
    legacy_mode = quality_level in {"legacy", "legacy_preserved"}
    if status in {
        "fora do edital",
        "fora edital",
        "rejeitada nivel superior",
        "inativa",
        "bloqueada",
    }:
        return False, status.replace(" ", "_"), profile
    # Uma execução da auditoria v2 anterior pode ter gravado estas duas marcas
    # no acervo antigo. Elas são respeitadas nos itens v2, mas não podem manter
    if not legacy_mode and status in {"rejeitada perfil inss", "rejeitada qualidade"}:
        return False, status.replace(" ", "_"), profile

    normalized_explanations = normalize_explanations(explanations)
    # Campos internos de auditoria (_audit_*, _fundamento_edital etc.) não fazem
    # parte do texto apresentado ao candidato e, portanto, não devem influenciar
    # a classificação temática da questão publicada.
    visible_explanations = " ".join(
        str(normalized_explanations.get(letter, "")) for letter in LETTERS
    )
    joined = " ".join([
        str(statement or ""),
        " ".join(normalize_options(options)),
        visible_explanations,
    ])
    text = f" {normalize_key(joined)} "

    # efetivamente à RGPS/RGPS, pois LOAS não foi listada no bloco TDAS deste edital.
    for marker in FORBIDDEN_ADVANCED_MARKERS:
        normalized_marker = normalize_key(marker)
        if not normalized_marker:
            continue
        if " " in normalized_marker:
            found = f" {normalized_marker} " in text
        else:
            found = re.search(rf"\b{re.escape(normalized_marker)}\b", text) is not None
        if found:
            return False, f"marcador_incompativel:{normalized_marker}", profile

    statement_length = len(normalize_statement(statement))
    if statement_length < 25:
        return False, "enunciado_insuficiente", profile
    if statement_length > 2200:
        return False, "complexidade_textual_excessiva", profile

    normalized_options = normalize_options(options)
    if len(normalized_options) != 5:
        return False, "alternativas_invalidas", profile
    if any(len(option) > 750 for option in normalized_options):
        return False, "alternativa_excessivamente_extensa", profile

    # Sinais de elaboração acadêmica/especializada sem relação com execução operacional.
    if re.search(r"\b(segundo o autor|conforme a teoria|na perspectiva de|abordagem epistemologica)\b", text):
        return False, "cobranca_academica", profile
    if re.search(r"\b(elaborar|emitir) (laudo|parecer|diagnostico clinico|avaliacao psicologica)\b", text):
        return False, "atribuicao_de_nivel_superior", profile

    # editoriais do perfil v2. Ele deve continuar disponível desde que permaneça
    # dentro do edital e sem marcadores de nível superior. Aplicar retroativamente
    # as exigências de explicação/auditoria do gerador novo ocultaria o banco
    # inteiro e deixaria visíveis apenas os 12 itens de reserva.
    if legacy_mode:
        return True, f"compativel_nivel_medio:{LEGACY_QUESTION_PROFILE_VERSION}", profile

    style_compatible, style_reason, _metrics = assess_inss_mcq(
        statement,
        normalized_options,
        answer=answer,
        explanations=explanations,
        quality_level=quality_level,
    )
    if not style_compatible:
        return False, f"perfil_inss:{style_reason}", profile

    return True, f"compativel_nivel_medio:{INSS_PROFILE_VERSION}", profile


def ensure_question_profile_schema():
    global PROFILE_SCHEMA_READY
    if PROFILE_SCHEMA_READY:
        return True

    # Caminho rápido para os acessos normais: verificar as colunas com uma consulta
    # sem linhas evita repetir diversos comandos ALTER TABLE em cada cold start.
    try:
        with db_cursor() as (_conn, cursor):
            cursor.execute("""
                SELECT cargo_codigo, escolaridade, perfil_cobranca,
                       status_adequacao, item_edital, motivo_adequacao, revisado_em
                FROM inss_questoes
                LIMIT 0
            """)
        PROFILE_SCHEMA_READY = True
        return True
    except Exception:
        pass

    try:
        with db_cursor() as (_conn, cursor):
            cursor.execute("ALTER TABLE inss_questoes ADD COLUMN IF NOT EXISTS cargo_codigo INTEGER")
            cursor.execute("ALTER TABLE inss_questoes ADD COLUMN IF NOT EXISTS escolaridade TEXT")
            cursor.execute("ALTER TABLE inss_questoes ADD COLUMN IF NOT EXISTS perfil_cobranca TEXT")
            cursor.execute("ALTER TABLE inss_questoes ADD COLUMN IF NOT EXISTS status_adequacao TEXT DEFAULT 'pendente'")
            cursor.execute("ALTER TABLE inss_questoes ADD COLUMN IF NOT EXISTS item_edital TEXT")
            cursor.execute("ALTER TABLE inss_questoes ADD COLUMN IF NOT EXISTS motivo_adequacao TEXT")
            cursor.execute("ALTER TABLE inss_questoes ADD COLUMN IF NOT EXISTS revisado_em TIMESTAMPTZ")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_inss_questoes_status_adequacao ON inss_questoes(status_adequacao)")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_inss_questoes_cargo_escolaridade ON inss_questoes(cargo_codigo, escolaridade)")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_inss_questoes_assunto_id_id ON inss_questoes(assunto_id, id)")
        PROFILE_SCHEMA_READY = True
        return True
    except Exception:
        # A API continua funcional em bases sem privilégio de ALTER; nesse caso,
        # aplica o filtro determinístico usando apenas as colunas legadas.
        return False


def ensure_user_progress_schema():
    """Cria/verifica o documento de progresso isolado por conta."""
    global USER_PROGRESS_SCHEMA_READY
    if USER_PROGRESS_SCHEMA_READY:
        return True

    try:
        with db_cursor() as (_conn, cursor):
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS inss_progresso_usuarios (
                    usuario_id BIGINT PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
                    dados JSONB NOT NULL DEFAULT '{}'::jsonb,
                    revisao BIGINT NOT NULL DEFAULT 0,
                    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
                )
            """)
            cursor.execute("""
                CREATE INDEX IF NOT EXISTS idx_inss_progresso_usuarios_atualizado
                ON inss_progresso_usuarios(atualizado_em DESC)
            """)
        USER_PROGRESS_SCHEMA_READY = True
        return True
    except Exception as exc:
        raise RuntimeError(
            "A tabela de progresso ainda não está disponível. Execute database/schema.sql no Supabase."
        ) from exc


def normalize_user_progress(value):
    if not isinstance(value, dict):
        raise ValueError("O progresso enviado está em formato inválido.")

    # Normalizar via JSON também impede tipos Python que não possam ser gravados
    # em JSONB e estabelece um limite previsível para a função serverless.
    if value.get("contestId") != "INSS_TSS":
        raise ValueError("Progresso de concurso incompatível.")
    raw = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    if len(raw.encode("utf-8")) > MAX_USER_PROGRESS_BYTES:
        raise ValueError("O progresso excedeu o limite seguro de sincronização.")
    normalized = json.loads(raw)
    normalized["version"] = 4
    normalized["contestId"] = "INSS_TSS"
    return normalized


def get_db():
    if not DB_URL:
        raise RuntimeError("Conexão PostgreSQL/Supabase indisponível.")
    return psycopg2.connect(DB_URL, connect_timeout=12, application_name="inss-tss-elite-cloud")


@contextmanager
def db_cursor():
    conn = get_db()
    try:
        with conn.cursor() as cursor:
            yield conn, cursor
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def json_value(value, fallback):
    if value is None:
        return fallback
    if isinstance(value, (dict, list)):
        return value
    if isinstance(value, str):
        try:
            return json.loads(value)
        except Exception:
            return fallback
    return fallback


def normalize_options(value):
    options = json_value(value, [])
    if not isinstance(options, list):
        return []
    output = []
    for index, option in enumerate(options[:5]):
        text = str(option or "").strip()
        letter = LETTERS[index]
        if not re.match(rf"^\s*{letter}\s*[).:\-]", text, flags=re.I):
            text = f"{letter}) {text}"
        output.append(text)
    return output


def normalize_explanations(value):
    parsed = json_value(value, {})
    if isinstance(parsed, dict):
        return {str(k): str(v) for k, v in parsed.items() if v is not None}
    if isinstance(value, str) and value.strip():
        return {"geral": value.strip()}
    return {}


def normalize_answer(value):
    text = str(value or "").strip().upper()
    direct = re.match(r"^([A-E])(?:\s*$|\s*[).:\-])", text)
    if direct:
        return direct.group(1)
    labelled = re.search(r"(?:ALTERNATIVA|LETRA|RESPOSTA|GABARITO)\s*[:\-]?\s*([A-E])\b", text)
    if labelled:
        return labelled.group(1)
    isolated = re.search(r"\b([A-E])\b", text)
    return isolated.group(1) if isolated else "A"


def b64url_encode(raw):
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def b64url_decode(value):
    padding = "=" * (-len(value) % 4)
    return base64.urlsafe_b64decode((value + padding).encode("ascii"))


def hash_password(password):
    """Gera hash PBKDF2 com salt individual sem acrescentar dependência ao backend."""
    salt = secrets.token_bytes(18)
    digest = hashlib.pbkdf2_hmac(
        "sha256",
        str(password).encode("utf-8"),
        salt,
        PASSWORD_HASH_ITERATIONS,
    )
    return f"pbkdf2_sha256${PASSWORD_HASH_ITERATIONS}${b64url_encode(salt)}${b64url_encode(digest)}"


def verify_password(password, stored_value):
    stored = str(stored_value or "")
    if stored.startswith("pbkdf2_sha256$"):
        try:
            algorithm, iterations_raw, salt_raw, digest_raw = stored.split("$", 3)
            iterations = int(iterations_raw)
            if algorithm != "pbkdf2_sha256" or not 100_000 <= iterations <= 1_000_000:
                return False
            expected = b64url_decode(digest_raw)
            calculated = hashlib.pbkdf2_hmac(
                "sha256",
                str(password).encode("utf-8"),
                b64url_decode(salt_raw),
                iterations,
            )
            return hmac.compare_digest(calculated, expected)
        except Exception:
            return False

    # Compatibilidade temporária: a primeira autenticação converte a senha
    # legada em texto simples para PBKDF2 no mesmo banco Supabase.
    return hmac.compare_digest(stored.encode("utf-8"), str(password).encode("utf-8"))


def create_token(user_id, username, is_admin):
    if not APP_SECRET:
        raise RuntimeError("Configure APP_SECRET para usar contas.")
    payload = {
        "uid": int(user_id),
        "username": str(username),
        "admin": bool(is_admin),
        "exp": int(time.time()) + TOKEN_TTL_SECONDS,
    }
    payload_raw = json.dumps(payload, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    encoded = b64url_encode(payload_raw)
    signature = hmac.new(APP_SECRET.encode("utf-8"), encoded.encode("ascii"), hashlib.sha256).digest()
    return f"{encoded}.{b64url_encode(signature)}"


def verify_token(token):
    if not APP_SECRET:
        raise PermissionError("Autenticação não configurada.")
    try:
        encoded, signature = token.split(".", 1)
        expected = hmac.new(APP_SECRET.encode("utf-8"), encoded.encode("ascii"), hashlib.sha256).digest()
        received = b64url_decode(signature)
        if not hmac.compare_digest(expected, received):
            raise PermissionError("Assinatura inválida.")
        payload = json.loads(b64url_decode(encoded).decode("utf-8"))
        if int(payload.get("exp", 0)) < int(time.time()):
            raise PermissionError("Sessão expirada.")
        if not payload.get("uid") or not payload.get("username"):
            raise PermissionError("Sessão inválida.")
        return payload
    except PermissionError:
        raise
    except Exception as exc:
        raise PermissionError("Sessão inválida.") from exc


def normalize_statement(text):
    text = re.sub(r"^\s*(?:quest[aã]o\s*\d+\s*[-:.]?|\d+\s*[).:-])\s*", "", str(text or ""), flags=re.I)
    return re.sub(r"\s+", " ", text).strip()


def is_near_duplicate(candidate, existing):
    normalized = normalize_statement(candidate).lower()
    if not normalized:
        return True
    for item in existing:
        other = normalize_statement(item).lower()
        if normalized == other:
            return True
        if len(normalized) > 70 and len(other) > 70:
            if difflib.SequenceMatcher(None, normalized, other).ratio() >= 0.88:
                return True
    return False


def _redact_provider_error(value):
    text = str(value or "")
    text = re.sub(r"gsk_[A-Za-z0-9_-]+", "[chave removida]", text)
    text = re.sub(r"sk-(?:proj-)?[A-Za-z0-9_-]{12,}", "[chave removida]", text)
    return text[:1200]


def _provider_error_message(value, fallback="Falha não detalhada pelo provedor."):
    if isinstance(value, dict):
        nested = value.get("error")
        if nested is not None and nested is not value:
            return _provider_error_message(nested, fallback)
        for key in ("message", "detail", "description", "code", "type"):
            content = value.get(key)
            if content not in (None, ""):
                return _redact_provider_error(content)
        try:
            return _redact_provider_error(json.dumps(value, ensure_ascii=False))
        except Exception:
            return fallback
    if isinstance(value, list):
        return " | ".join(_provider_error_message(item, fallback) for item in value[:4])
    text = _redact_provider_error(value)
    return text or fallback


def _extract_groq_content(data):
    try:
        content = data["choices"][0]["message"]["content"]
    except Exception as exc:
        message = _provider_error_message(data.get("error") if isinstance(data, dict) else data)
        raise RuntimeError(f"A Groq retornou uma resposta sem conteúdo: {message}") from exc

    if isinstance(content, list):
        parts = []
        for item in content:
            if isinstance(item, dict):
                parts.append(str(item.get("text") or item.get("content") or ""))
            else:
                parts.append(str(item))
        content = "".join(parts)
    content = str(content or "").strip()
    content = re.sub(r"^```(?:json)?\s*", "", content, flags=re.I)
    content = re.sub(r"\s*```$", "", content)
    if not content:
        raise RuntimeError("A Groq não retornou conteúdo aproveitável.")
    return content


class ProviderTimeoutError(RuntimeError):
    """A chamada ao provedor excedeu o orçamento seguro da função serverless."""


class ProviderOutputLimitError(RuntimeError):
    """O provedor encerrou a geração ao atingir o limite de saída."""


class ProviderTransientError(RuntimeError):
    """Falha temporária de rede ou servidor que admite nova tentativa curta."""

    def __init__(self, message, retry_after=2):
        super().__init__(message)
        self.retry_after = max(0, int(retry_after or 0))


class StructuredOutputError(RuntimeError):
    """A Groq não concluiu um JSON Schema; preserva a geração parcial para recuperação."""

    def __init__(self, message, failed_generation=None, key_index=None, provider_code="json_validate_failed"):
        super().__init__(message)
        self.failed_generation = failed_generation if isinstance(failed_generation, dict) else None
        self.key_index = key_index if isinstance(key_index, int) else None
        self.provider_code = str(provider_code or "json_validate_failed")


class ProviderRateLimitError(RuntimeError):
    """A Groq pediu uma pausa antes de aceitar outra geração."""

    def __init__(self, message, retry_after=60, scope="temporario"):
        super().__init__(message)
        self.retry_after = max(1, int(retry_after or 60))
        self.scope = str(scope or "temporario")


def _duration_to_seconds(value, default=60):
    text = str(value or "").strip().lower()
    if not text:
        return max(1, int(default))
    try:
        return max(1, int(float(text)))
    except (TypeError, ValueError):
        pass
    total = 0.0
    for number, unit in re.findall(r"([0-9]+(?:\.[0-9]+)?)\s*(ms|s|m|h|d)", text):
        amount = float(number)
        total += amount * {"ms": 0.001, "s": 1, "m": 60, "h": 3600, "d": 86400}[unit]
    return max(1, int(total or default))


def _groq_retry_details(headers):
    retry_after = _duration_to_seconds(headers.get("retry-after") if headers else None, 60)
    remaining_tokens = str(headers.get("x-ratelimit-remaining-tokens", "") if headers else "").strip()
    remaining_requests = str(headers.get("x-ratelimit-remaining-requests", "") if headers else "").strip()
    reset_tokens = _duration_to_seconds(headers.get("x-ratelimit-reset-tokens") if headers else None, retry_after)
    reset_requests = _duration_to_seconds(headers.get("x-ratelimit-reset-requests") if headers else None, retry_after)
    if remaining_tokens == "0":
        return max(retry_after, reset_tokens), "tokens"
    if remaining_requests == "0":
        return max(retry_after, reset_requests), "requisicoes"
    return retry_after, "temporario"


def _groq_key_order():
    """Retorna as chaves disponíveis, alternando a prioridade entre chamadas."""
    global _GROQ_KEY_CURSOR
    if not GROQ_API_KEYS:
        return [], 0
    now = time.monotonic()
    with _GROQ_KEY_LOCK:
        start = _GROQ_KEY_CURSOR % len(GROQ_API_KEYS)
        _GROQ_KEY_CURSOR = (_GROQ_KEY_CURSOR + 1) % len(GROQ_API_KEYS)
        order = [(start + offset) % len(GROQ_API_KEYS) for offset in range(len(GROQ_API_KEYS))]
        available = [
            index for index in order
            if _GROQ_KEY_COOLDOWNS.get(index, 0.0) <= now
            and _GROQ_KEY_DISABLED_UNTIL.get(index, 0.0) <= now
        ]
        if available:
            return available, 0
        waits = [
            max(_GROQ_KEY_COOLDOWNS.get(index, 0.0), _GROQ_KEY_DISABLED_UNTIL.get(index, 0.0)) - now
            for index in order
        ]
    return [], max(1, int(min(wait for wait in waits if wait > 0) + 0.999)) if any(wait > 0 for wait in waits) else 1


def _groq_next_available_wait(default=30):
    if not GROQ_API_KEYS:
        return max(1, int(default))
    now = time.monotonic()
    with _GROQ_KEY_LOCK:
        waits = [
            max(_GROQ_KEY_COOLDOWNS.get(index, 0.0), _GROQ_KEY_DISABLED_UNTIL.get(index, 0.0)) - now
            for index in range(len(GROQ_API_KEYS))
        ]
    positive = [wait for wait in waits if wait > 0]
    return max(1, int(min(positive) + 0.999)) if positive else max(1, int(default))


def _groq_mark_cooldown(key_index, seconds):
    until = time.monotonic() + max(1, int(seconds or 1))
    with _GROQ_KEY_LOCK:
        _GROQ_KEY_COOLDOWNS[key_index] = max(_GROQ_KEY_COOLDOWNS.get(key_index, 0.0), until)


def _groq_mark_disabled(key_index, seconds=3600):
    until = time.monotonic() + max(60, int(seconds or 3600))
    with _GROQ_KEY_LOCK:
        _GROQ_KEY_DISABLED_UNTIL[key_index] = max(_GROQ_KEY_DISABLED_UNTIL.get(key_index, 0.0), until)


def _groq_mark_success(key_index, headers=None):
    """Libera a chave e respeita preventivamente um reset com zero tokens."""
    remaining_tokens = str(headers.get("x-ratelimit-remaining-tokens", "") if headers else "").strip()
    with _GROQ_KEY_LOCK:
        _GROQ_KEY_DISABLED_UNTIL.pop(key_index, None)
        _GROQ_KEY_COOLDOWNS.pop(key_index, None)
    if remaining_tokens == "0":
        reset = _duration_to_seconds(headers.get("x-ratelimit-reset-tokens") if headers else None, 2)
        _groq_mark_cooldown(key_index, reset)



def _openai_state_wait():
    if not OPENAI_API_KEY:
        return 0, "nao_configurada"
    now = time.monotonic()
    with _OPENAI_STATE_LOCK:
        disabled = _OPENAI_DISABLED_UNTIL - now
        cooldown = _OPENAI_COOLDOWN_UNTIL - now
    wait = max(disabled, cooldown, 0.0)
    return (max(1, int(wait + 0.999)), "indisponivel") if wait > 0 else (0, "disponivel")


def _openai_mark_cooldown(seconds):
    global _OPENAI_COOLDOWN_UNTIL
    until = time.monotonic() + max(1, int(seconds or 1))
    with _OPENAI_STATE_LOCK:
        _OPENAI_COOLDOWN_UNTIL = max(_OPENAI_COOLDOWN_UNTIL, until)


def _openai_mark_disabled(seconds=3600):
    global _OPENAI_DISABLED_UNTIL
    until = time.monotonic() + max(60, int(seconds or 3600))
    with _OPENAI_STATE_LOCK:
        _OPENAI_DISABLED_UNTIL = max(_OPENAI_DISABLED_UNTIL, until)


def _openai_mark_success():
    global _OPENAI_COOLDOWN_UNTIL, _OPENAI_DISABLED_UNTIL
    with _OPENAI_STATE_LOCK:
        _OPENAI_COOLDOWN_UNTIL = 0.0
        _OPENAI_DISABLED_UNTIL = 0.0


def _extract_openai_content(data):
    try:
        choice = data["choices"][0]
        message = choice["message"]
    except Exception as exc:
        detail = _provider_error_message(data.get("error") if isinstance(data, dict) else data)
        raise RuntimeError(f"A OpenAI retornou uma resposta sem conteúdo: {detail}") from exc

    refusal = message.get("refusal") if isinstance(message, dict) else None
    if refusal:
        raise RuntimeError(f"A OpenAI recusou a solicitação: {_provider_error_message(refusal)}")
    finish_reason = str(choice.get("finish_reason") or "") if isinstance(choice, dict) else ""
    if finish_reason == "length":
        raise ProviderOutputLimitError("A OpenAI interrompeu a resposta ao atingir o limite de saída.")
    if finish_reason == "content_filter":
        raise RuntimeError("A OpenAI interrompeu a resposta por filtragem de conteúdo.")

    content = message.get("content") if isinstance(message, dict) else None
    if isinstance(content, list):
        parts = []
        for item in content:
            if isinstance(item, dict):
                parts.append(str(item.get("text") or item.get("content") or ""))
            else:
                parts.append(str(item))
        content = "".join(parts)
    content = str(content or "").strip()
    content = re.sub(r"^```(?:json)?\s*", "", content, flags=re.I)
    content = re.sub(r"\s*```$", "", content)
    if not content:
        raise RuntimeError("A OpenAI não retornou conteúdo aproveitável.")
    return content


def _call_openai_structured(
    prompt,
    schema_name,
    schema,
    temperature,
    max_tokens,
    reasoning_effort=OPENAI_REASONING_DEFAULT,
    timeout_seconds=38,
    response_mode="schema",
):
    del temperature  # Modelos de raciocínio são mais compatíveis sem temperatura explícita.
    if not OPENAI_API_KEY:
        raise RuntimeError("A variável OPENAI_API_KEY não está configurada no servidor.")
    wait_seconds, state = _openai_state_wait()
    if wait_seconds:
        raise ProviderRateLimitError(
            f"A rota OpenAI principal está em intervalo de segurança. Aguarde cerca de {wait_seconds} segundos.",
            wait_seconds,
            state,
        )

    effort = reasoning_effort if reasoning_effort in ("none", "low", "medium", "high", "xhigh") else OPENAI_REASONING_DEFAULT
    payload = {
        "model": OPENAI_MODEL,
        "messages": [
            {
                "role": "system",
                "content": (
                    "Responda exclusivamente no JSON exigido. Não use markdown, comentários ou texto fora do objeto. "
                    "Mantenha todo o conteúdo no edital de nível médio do cargo de Técnico e cumpra todas as chaves solicitadas."
                ),
            },
            {"role": "user", "content": prompt},
        ],
        "max_completion_tokens": max(256, min(OPENAI_MAX_OUTPUT_TOKENS, int(max_tokens))),
        "reasoning_effort": effort,
        "stream": False,
    }
    if response_mode == "json_object":
        payload["response_format"] = {"type": "json_object"}
        payload["messages"][0]["content"] += (
            " Use JSON Object e devolva todas as chaves pedidas, mesmo quando algum array ficar vazio."
        )
    else:
        payload["response_format"] = {
            "type": "json_schema",
            "json_schema": {
                "name": schema_name,
                "strict": True,
                "schema": schema,
            },
        }

    timeout_value = max(8, min(110, int(timeout_seconds or 38)))
    request = Request(
        OPENAI_ENDPOINT,
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {OPENAI_API_KEY}",
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "INSS-Elite/6.0",
        },
        method="POST",
    )
    try:
        with urlopen(request, timeout=timeout_value) as response:
            data = json.loads(response.read().decode("utf-8"))
        if isinstance(data, dict) and data.get("error"):
            raise RuntimeError(_provider_error_message(data.get("error")))
        parsed = json.loads(_extract_openai_content(data))
        _openai_mark_success()
        return parsed, str(data.get("model") or OPENAI_MODEL)
    except HTTPError as exc:
        raw_detail = exc.read().decode("utf-8", errors="replace")[:12000]
        try:
            detail = _provider_error_message(json.loads(raw_detail))
        except Exception:
            detail = _redact_provider_error(raw_detail)
        if exc.code in (401, 403):
            _openai_mark_disabled(3600)
            raise RuntimeError("A credencial OpenAI principal foi recusada pelo provedor.") from exc
        if exc.code == 429:
            retry_after = _duration_to_seconds(exc.headers.get("retry-after") if exc.headers else None, 60)
            _openai_mark_cooldown(retry_after)
            raise ProviderRateLimitError(
                f"A OpenAI principal atingiu um limite temporário. Aguarde cerca de {retry_after} segundos.",
                retry_after,
                "openai",
            ) from exc
        if exc.code in (408, 409, 500, 502, 503, 504):
            retry_after = _duration_to_seconds(exc.headers.get("retry-after") if exc.headers else None, 2)
            raise ProviderTransientError(
                f"A OpenAI principal respondeu com HTTP {exc.code}: {detail}",
                min(retry_after, 8),
            ) from exc
        raise RuntimeError(f"A OpenAI principal respondeu com HTTP {exc.code}: {detail}") from exc
    except (TimeoutError, socket.timeout) as exc:
        raise ProviderTimeoutError(
            f"A OpenAI principal não concluiu a resposta em {timeout_value} segundos."
        ) from exc
    except URLError as exc:
        reason = _redact_provider_error(exc.reason)
        if "timed out" in reason.lower():
            raise ProviderTimeoutError(
                f"A OpenAI principal não concluiu a resposta em {timeout_value} segundos."
            ) from exc
        raise ProviderTransientError(f"Não foi possível conectar à OpenAI principal: {reason}", 2) from exc
    except json.JSONDecodeError as exc:
        raise ProviderTransientError("A OpenAI retornou JSON incompleto ou inválido.", 1) from exc


def _openai_fallback_reason(error):
    if error is None:
        if not OPENAI_API_KEY:
            return "a chave OpenAI principal não está configurada no servidor"
        wait, _state = _openai_state_wait()
        if wait:
            return "a rota OpenAI principal está temporariamente indisponível"
        return "a OpenAI principal não concluiu a geração"
    if isinstance(error, ProviderRateLimitError):
        return "a OpenAI principal atingiu um limite temporário"
    if isinstance(error, ProviderOutputLimitError):
        return "a OpenAI principal atingiu o limite de saída mesmo após ampliar o orçamento"
    if isinstance(error, ProviderTimeoutError):
        return "a OpenAI principal excedeu o tempo de resposta"
    if isinstance(error, ProviderTransientError):
        return "a OpenAI principal teve uma falha temporária de rede ou servidor"
    text = normalize_key(_redact_provider_error(error))
    if "openai_api_key" in text or "ausente" in text or "nao configurada" in text:
        return "a chave OpenAI principal não está configurada no servidor"
    if "credencial" in text or "401" in text or "403" in text:
        return "a credencial OpenAI principal foi recusada"
    return "a OpenAI principal não concluiu a geração"


def _call_ai_structured(
    prompt,
    schema_name,
    schema,
    temperature,
    max_tokens,
    reasoning_effort=GROQ_REASONING_DEFAULT,
    timeout_seconds=38,
    max_attempts=1,
    response_mode="schema",
    preferred_key_index=None,
    openai_attempts=None,
):
    """Prioriza OpenAI com retentativa curta e orçamento total por etapa.

    ``timeout_seconds`` passa a representar o orçamento máximo da OpenAI nesta
    etapa, não o tempo de cada tentativa. Isso mantém as duas partes e o fallback
    dentro do limite serverless de 300 segundos.
    """
    primary_error = None
    requested_attempts = OPENAI_MAX_ATTEMPTS if openai_attempts is None else int(openai_attempts)
    requested_attempts = max(0, min(3, requested_attempts))
    wait, _state = _openai_state_wait()

    if OPENAI_API_KEY and wait == 0 and requested_attempts > 0:
        deadline = time.monotonic() + max(12, int(timeout_seconds or 38))
        attempt_tokens = max_tokens
        for attempt in range(requested_attempts):
            remaining = deadline - time.monotonic()
            if remaining < 8:
                break

            attempts_left = requested_attempts - attempt
            # Reserva pelo menos 18 s para uma segunda tentativa. A primeira
            # recebe a maior parte do orçamento, sem poder monopolizar a função.
            reserve = 18 * (attempts_left - 1)
            per_attempt_timeout = max(8, min(110, int(remaining - reserve)))
            try:
                parsed, actual_model = _call_openai_structured(
                    prompt,
                    schema_name,
                    schema,
                    temperature,
                    attempt_tokens,
                    reasoning_effort,
                    per_attempt_timeout,
                    response_mode,
                )
                return parsed, 0, actual_model, "openai", False, ""
            except ProviderRateLimitError as exc:
                primary_error = exc
                # O Retry-After normalmente excede o orçamento da requisição;
                # o cooldown é respeitado e a reserva assume imediatamente.
                break
            except ProviderOutputLimitError as exc:
                primary_error = exc
                attempt_tokens = min(
                    OPENAI_MAX_OUTPUT_TOKENS,
                    max(int(attempt_tokens * 1.5), int(attempt_tokens) + 2000),
                )
            except (ProviderTimeoutError, ProviderTransientError) as exc:
                primary_error = exc
            except Exception as exc:
                primary_error = exc
                # Falhas permanentes (credencial, pedido inválido, bloqueio de
                # conteúdo) não devem ser repetidas automaticamente.
                break

            if attempt + 1 >= requested_attempts:
                break
            remaining = deadline - time.monotonic()
            if remaining < 10:
                break
            delay = 1
            if isinstance(primary_error, ProviderTransientError):
                delay = max(1, min(5, primary_error.retry_after))
            delay = min(delay, max(0, int(remaining - 8)))
            if delay:
                time.sleep(delay)
    elif not OPENAI_API_KEY:
        primary_error = RuntimeError("OPENAI_API_KEY ausente")
    elif requested_attempts <= 0:
        primary_error = RuntimeError("OpenAI não repetida nesta recuperação")

    try:
        parsed, used_key_index, actual_model = _call_groq_structured(
            prompt,
            schema_name,
            schema,
            temperature,
            max_tokens,
            reasoning_effort,
            timeout_seconds,
            max_attempts,
            response_mode,
            preferred_key_index,
        )
        reason = _openai_fallback_reason(primary_error)
        warning = f"Aviso: {reason}; este conteúdo foi gerado pela reserva Groq."
        return parsed, used_key_index, actual_model, "groq", True, warning
    except StructuredOutputError:
        raise
    except Exception as backup_error:
        if primary_error is not None:
            raise RuntimeError(
                "Os provedores configurados não conseguiram concluir a geração. "
                f"Última falha da reserva: {_redact_provider_error(backup_error)}"
            ) from backup_error
        raise


def _call_groq_structured(
    prompt,
    schema_name,
    schema,
    temperature,
    max_tokens,
    reasoning_effort=GROQ_REASONING_DEFAULT,
    timeout_seconds=38,
    max_attempts=1,
    response_mode="schema",
    preferred_key_index=None,
):
    del max_attempts  # Compatibilidade com chamadas antigas; cada chave é tentada no máximo uma vez.
    if not GROQ_API_KEYS:
        raise RuntimeError("Configure OPENAI_API_KEY ou GROQ_API_KEY no servidor para usar IA.")

    payload = {
        "model": GROQ_MODEL,
        "messages": [
            {
                "role": "system",
                "content": (
                    "Responda exclusivamente no JSON exigido. Não use markdown, comentários ou texto fora do objeto. "
                    "Mantenha todo o conteúdo no edital de nível médio do cargo de Técnico e cumpra todas as chaves solicitadas."
                ),
            },
            {"role": "user", "content": prompt},
        ],
        "temperature": max(0.01, min(2.0, float(temperature))),
        "max_completion_tokens": max(256, min(6000, int(max_tokens))),
        "reasoning_effort": reasoning_effort if reasoning_effort in ("low", "medium", "high") else "low",
        "include_reasoning": False,
        "stream": False,
    }
    if response_mode == "json_object":
        payload["response_format"] = {"type": "json_object"}
        payload["messages"][0]["content"] += (
            " Use JSON Object e devolva todas as chaves pedidas, mesmo quando algum array ficar vazio."
        )
    else:
        payload["response_format"] = {
            "type": "json_schema",
            "json_schema": {
                "name": schema_name,
                "strict": True,
                "schema": schema,
            },
        }

    key_order, wait_seconds = _groq_key_order()
    if preferred_key_index in key_order:
        key_order = [preferred_key_index] + [index for index in key_order if index != preferred_key_index]
    if not key_order:
        raise ProviderRateLimitError(
            f"As rotas Groq estão em intervalo de segurança. Aguarde cerca de {wait_seconds} segundos.",
            wait_seconds,
            "temporario",
        )

    timeout_value = max(8, min(48, int(timeout_seconds or 38)))
    deadline = time.monotonic() + timeout_value
    rate_errors = []
    auth_failures = 0
    transient_errors = []

    for key_index in key_order:
        remaining = deadline - time.monotonic()
        if remaining < 6:
            break
        request = Request(
            GROQ_ENDPOINT,
            data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
            headers={
                "Authorization": f"Bearer {GROQ_API_KEYS[key_index]}",
                "Content-Type": "application/json",
                "Accept": "application/json",
                "User-Agent": "INSS-Elite/5.1",
            },
            method="POST",
        )
        try:
            with urlopen(request, timeout=max(6, int(remaining))) as response:
                response_headers = response.headers
                data = json.loads(response.read().decode("utf-8"))
            if isinstance(data, dict) and data.get("error"):
                raise RuntimeError(_provider_error_message(data.get("error")))
            parsed = json.loads(_extract_groq_content(data))
            _groq_mark_success(key_index, response_headers)
            return parsed, key_index + 1, str(data.get("model") or GROQ_MODEL)
        except HTTPError as exc:
            raw_detail = exc.read().decode("utf-8", errors="replace")[:12000]
            parsed_error = None
            try:
                parsed_error = json.loads(raw_detail)
                detail = _provider_error_message(parsed_error)
            except Exception:
                detail = _redact_provider_error(raw_detail)
            detail_lower = detail.lower()

            if exc.code in (401, 403):
                auth_failures += 1
                _groq_mark_disabled(key_index, 3600)
                continue

            if exc.code == 429:
                retry_after, scope = _groq_retry_details(exc.headers)
                _groq_mark_cooldown(key_index, retry_after)
                rate_errors.append((retry_after, scope))
                continue

            if exc.code in (400, 422) and any(term in detail_lower for term in (
                "json_schema", "response_format", "structured output", "schema validation",
                "generated json does not match", "failed_generation", "json_validate_failed",
            )):
                error_object = parsed_error.get("error", parsed_error) if isinstance(parsed_error, dict) else {}
                failed_raw = error_object.get("failed_generation") if isinstance(error_object, dict) else None
                failed_parsed = None
                if isinstance(failed_raw, dict):
                    failed_parsed = failed_raw
                elif isinstance(failed_raw, str) and failed_raw.strip():
                    cleaned = re.sub(r"^```(?:json)?\s*", "", failed_raw.strip(), flags=re.I)
                    cleaned = re.sub(r"\s*```$", "", cleaned)
                    try:
                        candidate = json.loads(cleaned)
                        if isinstance(candidate, dict):
                            failed_parsed = candidate
                    except Exception:
                        failed_parsed = None
                provider_code = error_object.get("code") if isinstance(error_object, dict) else "json_validate_failed"
                raise StructuredOutputError(
                    "A Groq não concluiu todas as chaves do formato estruturado. A recuperação automática será aplicada.",
                    failed_generation=failed_parsed,
                    key_index=key_index,
                    provider_code=provider_code,
                ) from exc

            if exc.code in (408, 409, 500, 502, 503, 504):
                transient_errors.append(f"HTTP {exc.code}: {detail}")
                continue
            raise RuntimeError(f"A Groq respondeu com HTTP {exc.code}: {detail}") from exc
        except (TimeoutError, socket.timeout) as exc:
            raise ProviderTimeoutError(
                f"A Groq não concluiu a resposta em {timeout_value} segundos."
            ) from exc
        except URLError as exc:
            reason = exc.reason
            reason_text = _redact_provider_error(reason)
            if isinstance(reason, (TimeoutError, socket.timeout)) or "timed out" in reason_text.lower():
                raise ProviderTimeoutError(
                    f"A Groq não concluiu a resposta em {timeout_value} segundos."
                ) from exc
            transient_errors.append(f"falha de conexão: {reason_text}")
            continue
        except json.JSONDecodeError as exc:
            raise RuntimeError("A Groq retornou JSON incompleto ou inválido.") from exc
        except StructuredOutputError:
            raise
        except RuntimeError as exc:
            transient_errors.append(_redact_provider_error(exc))
            continue

    if rate_errors:
        wait = _groq_next_available_wait(min(item[0] for item in rate_errors))
        scopes = {item[1] for item in rate_errors}
        if scopes == {"tokens"}:
            message = f"As rotas Groq atingiram o limite temporário de tokens. Aguarde cerca de {wait} segundos."
            scope = "tokens"
        elif scopes == {"requisicoes"}:
            message = f"As rotas Groq atingiram o limite temporário de requisições. Aguarde cerca de {wait} segundos."
            scope = "requisicoes"
        else:
            message = f"As rotas Groq solicitaram uma pausa temporária. Aguarde cerca de {wait} segundos."
            scope = "temporario"
        raise ProviderRateLimitError(message, wait, scope)

    if auth_failures >= len(key_order):
        raise RuntimeError("As chaves Groq foram recusadas. Gere novas credenciais e atualize o backend.")
    if transient_errors:
        raise RuntimeError(f"Não foi possível consultar a Groq: {transient_errors[-1]}")
    raise ProviderTimeoutError("A Groq não concluiu a geração dentro do orçamento da função.")

def call_ai_questions(prompt, quantity):
    quantity = max(1, min(5, int(quantity or 1)))
    schema = build_question_schema(quantity)
    output_budget = min(7800, max(4200, quantity * 1350))
    parsed, used_key_index, actual_model, provider, fallback_active, provider_warning = _call_ai_structured(
        prompt,
        "inss_inss_questions_v2",
        schema,
        0.22,
        output_budget,
        "low",
        timeout_seconds=26,
        openai_attempts=1,
    )
    questions = parsed.get("questoes") if isinstance(parsed, dict) else None
    if not isinstance(questions, list) or len(questions) != quantity:
        raise RuntimeError(
            f"A IA deveria retornar exatamente {quantity} questões neste lote, "
            f"mas devolveu {len(questions) if isinstance(questions, list) else 0}."
        )
    return questions, used_key_index, actual_model, provider, fallback_active, provider_warning


def call_ai_assistant(prompt):
    training_question_schema = {
        "type": "object",
        "properties": {
            "enunciado": {"type": "string"},
            "banca": {"type":"string","enum":["CEBRASPE","FCC","FGV"]},
            "formato": {"type":"string","enum":["CERTO_ERRADO","MULTIPLA_ESCOLHA"]},
            "alternativas": {
                "type": "array",
                "minItems": 2,
                "maxItems": 5,
                "items": {"type": "string"},
            },
            "resposta_correta": {"type": "string", "enum": LETTERS + ["CERTO", "ERRADO"]},
            "explicacao": {"type": "string"},
        },
        "required": ["banca", "formato", "enunciado", "alternativas", "resposta_correta", "explicacao"],
        "additionalProperties": False,
    }
    schema = {
        "type": "object",
        "properties": {
            "resposta": {"type": "string"},
            "resumo": {"type": "string"},
            "proximos_passos": {
                "type": "array",
                "maxItems": 5,
                "items": {"type": "string"},
            },
            "flashcards": {
                "type": "array",
                "maxItems": 8,
                "items": {
                    "type": "object",
                    "properties": {
                        "frente": {"type": "string"},
                        "verso": {"type": "string"},
                    },
                    "required": ["frente", "verso"],
                    "additionalProperties": False,
                },
            },
            "questoes_treino": {
                "type": "array",
                "maxItems": 3,
                "items": training_question_schema,
            },
        },
        "required": ["resposta", "resumo", "proximos_passos", "flashcards", "questoes_treino"],
        "additionalProperties": False,
    }
    parsed, used_key_index, actual_model, provider, fallback_active, provider_warning = _call_ai_structured(
        prompt, "inss_ai_assistant_grounded_v2", schema, 0.18, 2800, "low"
    )
    if not isinstance(parsed, dict) or not str(parsed.get("resposta", "")).strip():
        raise RuntimeError("A IA não retornou conteúdo aproveitável.")
    return parsed, used_key_index, actual_model, provider, fallback_active, provider_warning






def _clean_extracted_pdf_text(value):
    text = str(value or "").replace("\x00", " ").replace("\u200b", "")
    text = re.sub(r"[\t\r ]+", " ", text)
    text = re.sub(r"\n[ \t]+", "\n", text)
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def _extract_pdf_with_pypdf(raw):
    from pypdf import PdfReader
    reader = PdfReader(io.BytesIO(raw), strict=False)
    if reader.is_encrypted:
        try:
            decrypted = reader.decrypt("")
        except Exception as exc:
            raise ValueError("O PDF está protegido por senha.") from exc
        if not decrypted:
            raise ValueError("O PDF está protegido por senha.")
    total_pages = len(reader.pages)
    if total_pages <= 0:
        raise ValueError("O PDF não possui páginas legíveis.")
    if total_pages > MAX_EDITAL_PDF_PAGES:
        raise ValueError(f"O PDF deve ter no máximo {MAX_EDITAL_PDF_PAGES} páginas.")

    pages = []
    total_chars = 0
    for index, page in enumerate(reader.pages, start=1):
        if total_chars >= MAX_EDITAL_PDF_TEXT_CHARS:
            break
        text = ""
        try:
            text = page.extract_text() or ""
            if len(_clean_extracted_pdf_text(text)) < 20:
                text = page.extract_text(extraction_mode="layout", layout_mode_space_vertically=False) or text
        except Exception:
            text = ""
        text = _clean_extracted_pdf_text(text)
        if not text:
            continue
        remaining = MAX_EDITAL_PDF_TEXT_CHARS - total_chars
        excerpt = text[:remaining]
        pages.append(f"[PÁGINA {index}]\n{excerpt}")
        total_chars += len(excerpt)
    return total_pages, "\n\n".join(pages).strip()


def _extract_pdf_with_pdfminer(raw):
    from pdfminer.high_level import extract_text
    text = extract_text(io.BytesIO(raw), maxpages=MAX_EDITAL_PDF_PAGES, caching=False) or ""
    raw_pages = text.split("\f")
    pages = []
    total_chars = 0
    for index, page_text in enumerate(raw_pages[:MAX_EDITAL_PDF_PAGES], start=1):
        clean = _clean_extracted_pdf_text(page_text)
        if not clean:
            continue
        remaining = MAX_EDITAL_PDF_TEXT_CHARS - total_chars
        if remaining <= 0:
            break
        excerpt = clean[:remaining]
        pages.append(f"[PÁGINA {index}]\n{excerpt}")
        total_chars += len(excerpt)
    return max(1, min(len(pages), MAX_EDITAL_PDF_PAGES)), "\n\n".join(pages).strip()


def _extract_pdf_with_pdfium(raw):
    import pypdfium2 as pdfium
    document = pdfium.PdfDocument(raw)
    total_pages = len(document)
    if total_pages <= 0:
        raise ValueError("O PDF não possui páginas legíveis.")
    if total_pages > MAX_EDITAL_PDF_PAGES:
        raise ValueError(f"O PDF deve ter no máximo {MAX_EDITAL_PDF_PAGES} páginas.")
    pages = []
    total_chars = 0
    try:
        for index in range(total_pages):
            if total_chars >= MAX_EDITAL_PDF_TEXT_CHARS:
                break
            page = document[index]
            text_page = None
            try:
                text_page = page.get_textpage()
                text = _clean_extracted_pdf_text(text_page.get_text_range() or "")
            except Exception:
                text = ""
            finally:
                try:
                    if text_page is not None:
                        text_page.close()
                except Exception:
                    pass
                try:
                    page.close()
                except Exception:
                    pass
            if not text:
                continue
            remaining = MAX_EDITAL_PDF_TEXT_CHARS - total_chars
            excerpt = text[:remaining]
            pages.append(f"[PÁGINA {index + 1}]\n{excerpt}")
            total_chars += len(excerpt)
    finally:
        try:
            document.close()
        except Exception:
            pass
    return total_pages, "\n\n".join(pages).strip()


def extract_edital_pdf_bytes(raw, filename="edital.pdf", source_url=""):
    if not isinstance(raw, (bytes, bytearray)) or not raw:
        raise ValueError("Selecione um arquivo PDF.")
    raw = bytes(raw)
    if not raw.startswith(b"%PDF"):
        raise ValueError("O arquivo informado não é um PDF válido.")
    if len(raw) > MAX_EDITAL_PDF_BYTES:
        raise ValueError("O PDF deve ter no máximo 45 MB.")

    total_pages = 0
    full_text = ""
    extractor = ""
    for name, extractor_fn in (
        ("pdfium", _extract_pdf_with_pdfium),
        ("pypdf", _extract_pdf_with_pypdf),
        ("pdfminer", _extract_pdf_with_pdfminer),
    ):
        try:
            pages_count, extracted = extractor_fn(raw)
            total_pages = max(total_pages, int(pages_count or 0))
            if len(extracted) > len(full_text):
                full_text = extracted
                extractor = name
            if len(full_text) >= 300:
                break
        except ValueError:
            raise
        except Exception:
            continue

    if len(full_text) < 300:
        raise ValueError("Não foi possível extrair texto suficiente deste PDF. Tente o link direto do documento ou salve uma nova cópia em PDF.")

    clean_name = re.sub(r"[^\wÀ-ÿ .()\-]", "", os.path.basename(str(filename or "edital.pdf")))[:180] or "edital.pdf"
    normalized = normalize_key(full_text[:20_000])
    looks_like_edital = any(term in normalized for term in ("edital", "conteudo programatico", "cargo", "concurso", "prova"))
    return {
        "nome": clean_name,
        "hash": hashlib.sha256(raw).hexdigest(),
        "paginas": total_pages,
        "caracteres": len(full_text),
        "texto": full_text[:MAX_EDITAL_PDF_TEXT_CHARS],
        "extrator": extractor,
        "url_final": str(source_url or "")[:1200],
        "aviso": "" if looks_like_edital else "O arquivo foi carregado, mas confirme se ele corresponde ao edital do concurso.",
    }


class _SafePdfRedirectHandler(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        _validate_public_edital_url(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def _validate_public_edital_url(value):
    url = str(value or "").strip()
    parsed = urlparse(url)
    if parsed.scheme not in {"http", "https"} or not parsed.hostname or parsed.username or parsed.password:
        raise ValueError("Informe um link público válido iniciado por http:// ou https://.")
    if parsed.port and parsed.port not in {80, 443}:
        raise ValueError("O link usa uma porta não permitida.")
    host = parsed.hostname.strip().lower()
    if host in {"localhost", "localhost.localdomain"} or host.endswith(".local"):
        raise ValueError("O link informado não é público.")
    try:
        addresses = socket.getaddrinfo(host, parsed.port or (443 if parsed.scheme == "https" else 80), type=socket.SOCK_STREAM)
    except OSError as exc:
        raise ValueError("Não foi possível localizar o endereço do edital.") from exc
    for item in addresses:
        address = item[4][0].split("%", 1)[0]
        try:
            ip = ipaddress.ip_address(address)
        except ValueError:
            continue
        if not ip.is_global:
            raise ValueError("O link informado aponta para um endereço não público.")
    return url


def _download_public_resource(url, max_bytes, accept="application/pdf,text/html;q=0.8,*/*;q=0.5"):
    safe_url = _validate_public_edital_url(url)
    opener = build_opener(_SafePdfRedirectHandler())
    request = Request(safe_url, headers={
        "User-Agent": "Mozilla/5.0 (compatible; INSS-Elite/1.0)",
        "Accept": accept,
    })
    try:
        with opener.open(request, timeout=18) as response:
            final_url = _validate_public_edital_url(response.geturl())
            content_length = int(response.headers.get("Content-Length", "0") or 0)
            if content_length and content_length > max_bytes:
                raise ValueError("O arquivo do link ultrapassa o limite de 45 MB.")
            raw = response.read(max_bytes + 1)
            if len(raw) > max_bytes:
                raise ValueError("O arquivo do link ultrapassa o limite de 45 MB.")
            content_type = str(response.headers.get("Content-Type", "")).lower()
            return raw, final_url, content_type
    except HTTPError as exc:
        raise ValueError(f"O servidor do edital respondeu com erro HTTP {exc.code}.") from exc
    except URLError as exc:
        raise ValueError("Não foi possível acessar o link do edital.") from exc



def _parse_content_range_total(value):
    match = re.search(r"bytes\s+\d+-\d+/(\d+|\*)", str(value or ""), flags=re.I)
    if not match or match.group(1) == "*":
        return 0
    try:
        return int(match.group(1))
    except (TypeError, ValueError):
        return 0


def _filename_from_headers(headers, final_url):
    disposition = str(headers.get("Content-Disposition", "") or "")
    match = re.search(r"filename\*=UTF-8''([^;]+)|filename=\"?([^\";]+)", disposition, flags=re.I)
    candidate = ""
    if match:
        candidate = match.group(1) or match.group(2) or ""
        try:
            from urllib.parse import unquote
            candidate = unquote(candidate)
        except Exception:
            pass
    if not candidate:
        candidate = os.path.basename(urlparse(final_url).path) or "edital.pdf"
    candidate = re.sub(r"[^\wÀ-ÿ .()\-]", "", candidate)[:180].strip() or "edital.pdf"
    if not candidate.lower().endswith(".pdf"):
        candidate += ".pdf"
    return candidate


def inspect_public_pdf_resource(url):
    safe_url = _validate_public_edital_url(url)
    opener = build_opener(_SafePdfRedirectHandler())
    request = Request(safe_url, headers={
        "User-Agent": "Mozilla/5.0 (compatible; INSS-Elite/1.0)",
        "Accept": "application/pdf,*/*;q=0.6",
        "Range": "bytes=0-7",
        "Accept-Encoding": "identity",
    })
    try:
        with opener.open(request, timeout=24) as response:
            final_url = _validate_public_edital_url(response.geturl())
            content_type = str(response.headers.get("Content-Type", "") or "").lower()
            content_range = str(response.headers.get("Content-Range", "") or "")
            total_bytes = _parse_content_range_total(content_range)
            if not total_bytes:
                try:
                    total_bytes = int(response.headers.get("Content-Length", "0") or 0)
                except (TypeError, ValueError):
                    total_bytes = 0
            first_bytes = response.read(8)
            if not first_bytes.startswith(b"%PDF") and "application/pdf" not in content_type and ".pdf" not in urlparse(final_url).path.lower():
                raise ValueError("O link não retornou um arquivo PDF válido.")
            if total_bytes <= 0:
                raise ValueError("O servidor do edital não informou o tamanho do arquivo.")
            if total_bytes > MAX_EDITAL_PDF_BYTES:
                raise ValueError("O arquivo do link ultrapassa o limite de 45 MB.")
            return {
                "bytes": total_bytes,
                "final_url": final_url,
                "content_type": content_type or "application/pdf",
                "filename": _filename_from_headers(response.headers, final_url),
                "accept_ranges": bool(content_range) or "bytes" in str(response.headers.get("Accept-Ranges", "")).lower(),
            }
    except HTTPError as exc:
        raise ValueError(f"O servidor do edital respondeu com erro HTTP {exc.code}.") from exc
    except URLError as exc:
        raise ValueError("Não foi possível acessar o link do edital.") from exc


def download_public_pdf_range(url, start, end):
    safe_url = _validate_public_edital_url(url)
    try:
        start = int(start)
        end = int(end)
    except (TypeError, ValueError) as exc:
        raise ValueError("Intervalo inválido para o download do edital.") from exc
    if start < 0 or end < start:
        raise ValueError("Intervalo inválido para o download do edital.")
    if (end - start + 1) > MAX_EDITAL_PROXY_CHUNK_BYTES:
        raise ValueError("O trecho solicitado excede o limite permitido.")

    opener = build_opener(_SafePdfRedirectHandler())
    request = Request(safe_url, headers={
        "User-Agent": "Mozilla/5.0 (compatible; INSS-Elite/1.0)",
        "Accept": "application/pdf,*/*;q=0.6",
        "Range": f"bytes={start}-{end}",
        "Accept-Encoding": "identity",
    })
    try:
        with opener.open(request, timeout=24) as response:
            final_url = _validate_public_edital_url(response.geturl())
            status = int(getattr(response, "status", 200) or 200)
            content_range = str(response.headers.get("Content-Range", "") or "")
            total_bytes = _parse_content_range_total(content_range)
            if status != 206 and start > 0:
                raise ValueError("O servidor do edital não aceita download em partes. Use o processamento alternativo.")
            raw = response.read((end - start + 1) + 1)
            if len(raw) > (end - start + 1):
                raw = raw[:end - start + 1]
            if not raw:
                raise ValueError("O download do edital foi interrompido.")
            if start == 0 and not raw.startswith(b"%PDF"):
                raise ValueError("O link não retornou um arquivo PDF válido.")
            return raw, final_url, total_bytes, content_range
    except HTTPError as exc:
        raise ValueError(f"O servidor do edital respondeu com erro HTTP {exc.code}.") from exc
    except URLError as exc:
        raise ValueError("Não foi possível acessar o link do edital.") from exc

def extract_edital_from_url(url):
    raw, final_url, content_type = _download_public_resource(url, MAX_EDITAL_PDF_BYTES)
    if raw.startswith(b"%PDF"):
        filename = os.path.basename(urlparse(final_url).path) or "edital.pdf"
        return extract_edital_pdf_bytes(raw, filename, final_url)

    if "text/html" not in content_type and not raw.lstrip().lower().startswith((b"<!doctype html", b"<html")):
        raise ValueError("O link não retornou um arquivo PDF.")
    html = raw[:MAX_EDITAL_LINK_HTML_BYTES].decode("utf-8", errors="ignore")
    candidates = re.findall(r"(?:href|src|data)\s*=\s*[\"']([^\"']+)[\"']", html, flags=re.I)
    pdf_links = []
    for candidate in candidates:
        absolute = urljoin(final_url, candidate.strip())
        parsed = urlparse(absolute)
        if parsed.scheme in {"http", "https"} and (".pdf" in parsed.path.lower() or "pdf" in parsed.query.lower()):
            pdf_links.append(absolute)
    for candidate in pdf_links[:8]:
        try:
            pdf_raw, pdf_url, _ = _download_public_resource(candidate, MAX_EDITAL_PDF_BYTES, "application/pdf,*/*;q=0.5")
            if pdf_raw.startswith(b"%PDF"):
                filename = os.path.basename(urlparse(pdf_url).path) or "edital.pdf"
                return extract_edital_pdf_bytes(pdf_raw, filename, pdf_url)
        except ValueError:
            continue
    raise ValueError("A página foi aberta, mas não encontramos um link direto para o PDF. Cole o endereço que termina em .pdf.")

def extract_edital_pdf(pdf_base64, filename="edital.pdf"):
    encoded = str(pdf_base64 or "").strip()
    if not encoded:
        raise ValueError("Selecione um arquivo PDF.")
    if "," in encoded and encoded.lower().startswith("data:"):
        encoded = encoded.split(",", 1)[1]
    try:
        raw = base64.b64decode(encoded, validate=True)
    except Exception as exc:
        raise ValueError("O arquivo PDF não pôde ser lido.") from exc
    return extract_edital_pdf_bytes(raw, filename)

def select_relevant_edital_pdf_excerpt(text, topic, subject_name="", related_items=None, max_chars=9_000):
    source = str(text or "").strip()[:MAX_EDITAL_PDF_TEXT_CHARS]
    if not source:
        return ""
    query = " ".join([str(topic or ""), str(subject_name or ""), " ".join(related_items or [])])
    tokens = {token for token in normalize_key(query).split() if len(token) >= 4}
    page_parts = re.split(r"(?=\[PÁGINA\s+\d+\])", source, flags=re.IGNORECASE)
    chunks = []
    order = 0
    for page in page_parts:
        page = page.strip()
        if not page:
            continue
        paragraphs = [part.strip() for part in re.split(r"\n\s*\n", page) if part.strip()]
        buffer = ""
        for paragraph in paragraphs:
            if len(buffer) + len(paragraph) + 2 > 1800 and buffer:
                chunks.append((order, buffer))
                order += 1
                buffer = ""
            buffer = f"{buffer}\n\n{paragraph}".strip()
        if buffer:
            chunks.append((order, buffer))
            order += 1
    if not chunks:
        chunks = [(0, source[:max_chars])]

    ranked = []
    for index, chunk in chunks:
        normalized = normalize_key(chunk)
        score = sum(3 for token in tokens if token in normalized)
        score += sum(normalized.count(token) for token in tokens)
        if "conteudo programatico" in normalized or "conhecimentos especificos" in normalized:
            score += 4
        if "cargo de Técnico" in normalized or "técnico do seguro social" in normalized:
            score += 4
        ranked.append((score, index, chunk))
    ranked.sort(key=lambda item: (-item[0], item[1]))
    selected = []
    used = 0
    for score, index, chunk in ranked:
        if score <= 0 and selected:
            continue
        available = max_chars - used
        if available <= 0:
            break
        selected.append((index, chunk[:available]))
        used += min(len(chunk), available)
        if used >= max_chars:
            break
    if not selected:
        selected = [(0, source[:max_chars])]
    selected.sort(key=lambda item: item[0])
    return "\n\n".join(chunk for _, chunk in selected).strip()


def extract_pdf_grounding_items(excerpt):
    text = str(excerpt or "")
    terms, references = [], []
    official_pattern = re.compile(
        r"\b(?:Sistema|Programa|Plano|Política|Cadastro|Índice|Benefício|Serviço|Centro|Conselho|Secretaria)"
        r"(?:\s+(?:de|da|do|dos|das|para|à|ao|a|e|em|no|na|Nacional|Federal|Distrital|Único|"
        r"[A-ZÁÉÍÓÚÂÊÔÃÕÇ][\wÀ-ÿ-]*)){1,14}"
    )
    legal_pattern = re.compile(
        r"\b(?:Lei|Decreto|Resolução|Portaria|Instrução\s+Normativa|Emenda\s+Constitucional)"
        r"(?:\s+(?:Federal|Distrital|CNAS|n[ºo°.]?))*\s*n?[ºo°.]?\s*[0-9][0-9.]*"
        r"(?:/[0-9]{2,4})?",
        re.IGNORECASE,
    )
    for match in official_pattern.finditer(text):
        item = re.sub(r"\s+", " ", match.group(0)).strip(" ,.;:")
        if 8 <= len(item) <= 180 and normalize_key(item) not in {normalize_key(value) for value in terms}:
            terms.append(item)
        if len(terms) >= 70:
            break
    for match in legal_pattern.finditer(text):
        item = re.sub(r"\s+", " ", match.group(0)).strip(" ,.;:")
        if item and normalize_key(item) not in {normalize_key(value) for value in references}:
            references.append(item)
        if len(references) >= 50:
            break
    acronym_pattern = re.compile(r"(?<![\wÀ-ÿ])([A-ZÁÉÍÓÚÇ]{2,}(?:[/-][A-ZÁÉÍÓÚÇ0-9]{1,})*)(?![\wÀ-ÿ])")
    for raw in acronym_pattern.findall(text):
        item = raw.strip()
        if item and normalize_key(item) not in {normalize_key(value) for value in terms}:
            terms.append(item)
        if len(terms) >= 90:
            break
    return terms, references


STUDY_SOURCE_GUIDES = INSS_CATALOG["sourceGuides"]


# Vocabulário institucional fechado usado pela Central de Estudos. O objetivo não
# é transformar o modelo em fonte jurídica, mas impedir que ele complete lacunas
# criando sistemas, programas, siglas, órgãos ou benefícios com aparência oficial.
STUDY_TRUSTED_TERMS = INSS_CATALOG["sourceGuides"]

# Expansões canônicas mais suscetíveis a confusão. Quando o modelo escreve uma
# expressão seguida de uma sigla entre parênteses, o backend confere a relação.
STUDY_CANONICAL_ACRONYM_EXPANSIONS = {'INSS': 'Instituto Nacional do Seguro Social', 'RGPS': 'Regime Geral de Previdência Social', 'RPPS': 'Regime Próprio de Previdência Social', 'BPC': 'Benefício de Prestação Continuada', 'LOAS': 'Lei Orgânica da Assistência Social', 'RPS': 'Regulamento da Previdência Social', 'CRPS': 'Conselho de Recursos da Previdência Social', 'RFB': 'Receita Federal do Brasil', 'CTC': 'Certidão de Tempo de Contribuição', 'CNIS': 'Cadastro Nacional de Informações Sociais', 'DER': 'Data de Entrada do Requerimento', 'DIB': 'Data de Início do Benefício', 'RMI': 'Renda Mensal Inicial', 'SB': 'Salário de Benefício'}

STUDY_GENERIC_ALLOWED_ACRONYMS = {'CF', 'EC', 'INSS', 'RPS', 'PDF', 'RMI', 'HTTP', 'RGPS', 'CNIS', 'DIB', 'RFB', 'HTTPS', 'SB', 'RPPS', 'CPF', 'CTC', 'BPC', 'CRPS', 'LC', 'LOAS', 'IN', 'URL', 'DER'}

# Termos conhecidos por terem surgido como preenchimento inventado. Eles não são
# usados como fonte oficial desta aplicação e são bloqueados em qualquer campo.
STUDY_BLOCKED_GROUNDING_PATTERNS = []

STUDY_TRUSTED_REFERENCE_ROOTS = INSS_CATALOG["sourceGuides"]


def _study_acronym_code(value):
    code = unicodedata.normalize("NFKD", str(value or ""))
    code = "".join(ch for ch in code if not unicodedata.combining(ch)).upper()
    code = re.sub(r"[^A-Z]", "", code)
    # RGPS, CF/1988 e variantes devem ser comparadas pela parte alfabética.
    return code


def build_study_grounding_catalog(subject_id, topic, source_guide, related_edital_items, pdf_excerpt="", pdf_name=""):
    subject_id = str(subject_id or "").strip().upper()
    pdf_terms, pdf_references = extract_pdf_grounding_items(pdf_excerpt)
    trusted_terms = []
    for item in (
        list(STUDY_TRUSTED_TERMS.get(subject_id, []))
        + list(source_guide or [])
        + list(related_edital_items or [])
        + [str(topic or "").strip()]
        + list(pdf_terms)
    ):
        clean = re.sub(r"\s+", " ", str(item or "")).strip()
        if clean and normalize_key(clean) not in {normalize_key(existing) for existing in trusted_terms}:
            trusted_terms.append(clean)

    allowed_acronyms = set(STUDY_GENERIC_ALLOWED_ACRONYMS)
    allowed_acronyms.update(STUDY_CANONICAL_ACRONYM_EXPANSIONS.keys())
    acronym_pattern = re.compile(r"(?<![\wÀ-ÿ])([A-ZÁÉÍÓÚÇ]{2,}(?:[/-][A-ZÁÉÍÓÚÇ0-9]{1,})*)(?![\wÀ-ÿ])")
    for item in trusted_terms:
        for raw in acronym_pattern.findall(item):
            for part in re.split(r"[/\-]", raw.upper()):
                code = _study_acronym_code(part)
                if code:
                    allowed_acronyms.add(code)

    trusted_references = []
    for item in list(STUDY_TRUSTED_REFERENCE_ROOTS.get(subject_id, [])) + list(source_guide or []) + list(related_edital_items or []) + list(pdf_references) + ([f"Edital enviado em PDF: {pdf_name}"] if pdf_excerpt and pdf_name else []):
        clean = re.sub(r"\s+", " ", str(item or "")).strip()
        if clean and normalize_key(clean) not in {normalize_key(existing) for existing in trusted_references}:
            trusted_references.append(clean)

    normalized_topic = normalize_key(topic)
    topic_tokens = {token for token in normalized_topic.split() if len(token) >= 4}
    prompt_terms = []
    always_prompt = {'PREVIDENCIARIO': {'RGPS', 'CNIS', 'BPC', 'INSS', 'RPPS'}}.get(subject_id, set())
    priority_items = [str(topic or "").strip()] + list(related_edital_items or []) + list(source_guide or [])
    for item in priority_items + trusted_terms:
        clean = re.sub(r"\s+", " ", str(item or "")).strip()
        normalized_item = normalize_key(clean)
        relevant = (
            clean in always_prompt
            or clean in priority_items
            or bool(topic_tokens and any(token in normalized_item for token in topic_tokens))
        )
        if clean and relevant and normalize_key(clean) not in {normalize_key(existing) for existing in prompt_terms}:
            prompt_terms.append(clean)
        if len(prompt_terms) >= 45:
            break

    return {
        "subject_id": subject_id,
        "topic": re.sub(r"\s+", " ", str(topic or "")).strip(),
        "trusted_terms": trusted_terms,
        "prompt_terms": prompt_terms,
        "trusted_references": trusted_references,
        "allowed_acronyms": sorted(allowed_acronyms),
        "pdf_excerpt": str(pdf_excerpt or "")[:9_000],
        "pdf_name": str(pdf_name or "")[:180],
    }


def _study_grounding_issues(value, catalog):
    text = re.sub(r"\s+", " ", str(value or "")).strip()
    if not text:
        return []
    issues = []
    for pattern in STUDY_BLOCKED_GROUNDING_PATTERNS:
        match = pattern.search(text)
        if match:
            issues.append(f"termo não autorizado: {match.group(0)}")

    allowed = {str(item).upper() for item in (catalog or {}).get("allowed_acronyms", [])}
    parenthetical = re.compile(r"\(([A-ZÁÉÍÓÚÇ][A-ZÁÉÍÓÚÇ0-9/-]{1,14})(?:\s*[-–—]\s*\d{2,4})?\)")
    for match in parenthetical.finditer(text):
        raw = match.group(1)
        code = _study_acronym_code(raw)
        if not code or re.fullmatch(r"[IVXLCDM]+", code):
            continue
        if code not in allowed:
            issues.append(f"sigla não reconhecida: {raw}")
            continue
        canonical = STUDY_CANONICAL_ACRONYM_EXPANSIONS.get(code)
        if canonical:
            prefix = text[max(0, match.start() - 180):match.start()]
            prefix = re.split(r"[.!?;:]", prefix)[-1]
            normalized_prefix = normalize_key(prefix)
            if normalized_prefix and not any(normalize_key(expansion) in normalized_prefix for expansion in canonical):
                # Não exige expansão quando a sigla já aparece imediatamente antes
                # dos parênteses e o conteúdo entre parênteses é apenas ano/edição.
                immediate = normalize_key(prefix[-30:]).replace(" ", "")
                if code.lower() not in immediate:
                    issues.append(f"expansão incompatível para {raw}")

    # Nomes com aparência oficial também precisam estar na base fechada. Isso
    # bloqueia, por exemplo, um “Programa Nacional ...” ou “Sistema ...” criado
    # pelo modelo mesmo quando ele não fornece sigla.
    official_name_pattern = re.compile(
        r"\b(?:Sistema|Programa|Plano|Política|Cadastro|Índice|Benefício|Serviço)"
        r"(?:\s+(?:de|da|do|dos|das|para|à|ao|a|e|em|no|na|Nacional|Federal|Distrital|Único|"
        r"[A-ZÁÉÍÓÚÂÊÔÃÕÇ][\wÀ-ÿ-]*)){2,14}",
    )
    trusted_normalized = [normalize_key(item) for item in (catalog or {}).get("trusted_terms", [])]
    pdf_normalized = normalize_key((catalog or {}).get("pdf_excerpt", ""))
    for match in official_name_pattern.finditer(text):
        candidate = match.group(0).strip()
        normalized_candidate = normalize_key(candidate)
        if normalized_candidate and normalized_candidate not in pdf_normalized and not any(
            trusted and (trusted in normalized_candidate or normalized_candidate in trusted)
            for trusted in trusted_normalized
        ):
            issues.append(f"denominação institucional sem fonte: {candidate}")

    # Números de leis, decretos, resoluções e portarias só são aceitos quando a
    # própria fonte consta do catálogo da matéria/tópico.
    legal_pattern = re.compile(
        r"\b(?:Lei|Decreto|Resolução|Portaria|Instrução\s+Normativa|Emenda\s+Constitucional)"
        r"(?:\s+(?:Federal|Distrital|CNAS|n[ºo°.]?))*\s*n?[ºo°.]?\s*[0-9][0-9.]*"
        r"(?:/[0-9]{2,4})?",
        re.IGNORECASE,
    )
    trusted_references_normalized = [normalize_key(item) for item in (catalog or {}).get("trusted_references", [])]
    for match in legal_pattern.finditer(text):
        citation = match.group(0).strip()
        normalized_citation = normalize_key(citation)
        if normalized_citation and normalized_citation not in pdf_normalized and not any(
            trusted and (normalized_citation in trusted or trusted in normalized_citation)
            for trusted in trusted_references_normalized
        ):
            issues.append(f"citação normativa não autorizada: {citation}")

    # Siglas hifenizadas ou separadas por barra têm forte aparência institucional.
    # Se não pertencem ao catálogo fechado, são bloqueadas mesmo fora de parênteses.
    institutional_acronyms = re.compile(r"(?<![\wÀ-ÿ])([A-ZÁÉÍÓÚÇ]{2,}(?:[-/][A-ZÁÉÍÓÚÇ0-9]{1,})+)(?![\wÀ-ÿ])")
    for raw in institutional_acronyms.findall(text):
        parts = [_study_acronym_code(part) for part in re.split(r"[-/]", raw)]
        unknown = [part for part in parts if part and not part.isdigit() and part not in allowed]
        if unknown:
            issues.append(f"sigla institucional não reconhecida: {raw}")

    return list(dict.fromkeys(issues))


def _sanitize_study_text(value, catalog):
    text = re.sub(r"\s+", " ", str(value or "")).strip()
    if not text:
        return "", []
    if not _study_grounding_issues(text, catalog):
        return text, []

    pieces = re.split(r"(?<=[.!?;])\s+", text)
    safe = []
    removed = []
    for piece in pieces:
        issues = _study_grounding_issues(piece, catalog)
        if issues:
            removed.extend(issues)
        elif piece.strip():
            safe.append(piece.strip())
    return " ".join(safe).strip(), list(dict.fromkeys(removed))


def _study_reference_is_grounded(value, catalog):
    text = re.sub(r"\s+", " ", str(value or "")).strip()
    if not text or _study_grounding_issues(text, catalog):
        return False
    subject_id = str((catalog or {}).get("subject_id", ""))
    # Conteúdos não jurídicos admitem fundamentos descritivos.
    if subject_id in {"PORTUGUES", "INFORMATICA", "RACIOCINIO_LOGICO"}:
        return True
    normalized = normalize_key(text)
    pdf_normalized = normalize_key((catalog or {}).get("pdf_excerpt", ""))
    if normalized and normalized in pdf_normalized:
        return True
    for trusted in (catalog or {}).get("trusted_references", []):
        trusted_normalized = normalize_key(trusted)
        if trusted_normalized and (trusted_normalized in normalized or normalized in trusted_normalized):
            return True
    return False


def enforce_study_grounding(material, catalog, mode_key="AULA"):
    """Remove alegações institucionais sem lastro antes de enviar a aula ao aluno.

    O filtro é deliberadamente conservador: preserva explicações conceituais, mas
    elimina a sentença ou o item que contém sigla, expansão ou fonte não autorizada.
    Quando uma remoção deixa um campo essencial vazio, ele é reconstruído apenas
    com o tópico e as fontes já aprovadas, sem chamar a IA novamente.
    """
    source = material if isinstance(material, dict) else {}
    removed = []

    def safe_text(value, fallback=""):
        clean, issues = _sanitize_study_text(value, catalog)
        removed.extend(issues)
        return clean or fallback

    def safe_list(value, limit=12):
        result = []
        for item in value if isinstance(value, list) else []:
            clean = safe_text(item)
            if clean:
                result.append(clean)
            if len(result) >= limit:
                break
        return result

    topic = str((catalog or {}).get("topic") or "o tópico selecionado")
    trusted_refs = list((catalog or {}).get("trusted_references", []))
    trusted_terms = list((catalog or {}).get("trusted_terms", []))

    title = safe_text(source.get("titulo"), f"Estudo orientado: {topic}")
    introduction = safe_text(
        source.get("introducao"),
        f"Este material aborda {topic} somente com base nos itens do edital e nas fontes oficiais indicadas.",
    )
    objectives = safe_list(source.get("objetivos"), 6)
    if not objectives:
        objectives = [
            f"Compreender os conceitos e as denominações oficiais de {topic}.",
            "Distinguir competências, fluxos e limites cobrados pela banca sem recorrer a termos inventados.",
        ]

    sections = []
    for index, raw in enumerate(source.get("secoes", []) if isinstance(source.get("secoes"), list) else [], start=1):
        if not isinstance(raw, dict):
            continue
        section_title = safe_text(raw.get("titulo"), f"Aspecto {index} de {topic}")
        explanation = safe_text(raw.get("explicacao"))
        if len(explanation) < 120:
            fallback_term = trusted_terms[min(index - 1, len(trusted_terms) - 1)] if trusted_terms else topic
            safe_complement = (
                f"Este aspecto deve ser compreendido a partir de {fallback_term}, com atenção ao conceito, "
                "à finalidade, ao fluxo de atendimento, às competências e aos limites definidos pelas fontes oficiais. "
                "A ausência de denominação expressa não autoriza criar sistema, programa ou sigla para completar a explicação."
            )
            explanation = f"{explanation} {safe_complement}".strip()
        points = safe_list(raw.get("pontos_chave"), 8)
        if len(points) < 3:
            points.extend([
                f"Relacionar {section_title} ao objeto expresso no edital.",
                "Distinguir atribuições operacionais do Técnico do Seguro Social de atos privativos de nível superior.",
                "Confirmar denominações, fluxos e competências nas fontes oficiais indicadas.",
            ][: 3 - len(points)])
        base_normativa = []
        for item in raw.get("base_normativa", []) if isinstance(raw.get("base_normativa"), list) else []:
            clean = safe_text(item)
            if clean and _study_reference_is_grounded(clean, catalog):
                base_normativa.append(clean)
            elif clean:
                removed.append(f"fonte sem lastro removida: {clean[:80]}")
        distinctions = safe_list(raw.get("distincoes_cobradas"), 5)
        example = safe_text(
            raw.get("exemplo_pratico"),
            "Na prática, a atuação deve seguir o fluxo oficial do serviço e respeitar as competências de cada profissional da equipe.",
        )
        sections.append({
            "titulo": section_title,
            "explicacao": explanation,
            "pontos_chave": points[:8],
            "base_normativa": base_normativa[:5],
            "distincoes_cobradas": distinctions[:5],
            "exemplo_pratico": example,
        })

    required_sections = 4 if str(mode_key).upper() == "AULA" else (2 if str(mode_key).upper() in {"REVISAO", "PLANO"} else 1)
    while len(sections) < required_sections:
        idx = len(sections) + 1
        reference = trusted_refs[(idx - 1) % len(trusted_refs)] if trusted_refs else topic
        sections.append({
            "titulo": f"Ponto oficial {idx}: {topic}",
            "explicacao": (
                f"Revise {topic} a partir de {reference}. Identifique conceito, finalidade, público, fluxo, "
                "competências e limites, sem atribuir ao Técnico do Seguro Social atos privativos de outras profissões."
            ),
            "pontos_chave": [
                "Usar a denominação presente na fonte oficial.",
                "Relacionar o conteúdo às atribuições de nível médio do cargo de Técnico.",
                "Evitar conclusões que não possam ser sustentadas pelo edital ou pela norma indicada.",
            ],
            "base_normativa": [reference] if trusted_refs else [],
            "distincoes_cobradas": ["Denominação oficial x termo inventado", "apoio operacional x atribuição privativa"],
            "exemplo_pratico": "Em uma questão, descarte a alternativa que cria órgão, programa ou sistema não previsto na fonte oficial.",
        })

    references = []
    for raw in source.get("referencias_essenciais", []) if isinstance(source.get("referencias_essenciais"), list) else []:
        if not isinstance(raw, dict):
            continue
        ref_source = safe_text(raw.get("fonte"))
        if not ref_source or not _study_reference_is_grounded(ref_source, catalog):
            if ref_source:
                removed.append(f"referência sem lastro removida: {ref_source[:80]}")
            continue
        references.append({
            "fonte": ref_source,
            "ponto_cobrado": safe_text(raw.get("ponto_cobrado"), "Conceitos, competências, fluxos e limites relacionados ao tópico."),
            "alerta": safe_text(raw.get("alerta"), "Não atribuir à fonte regra, prazo ou sistema que ela não estabelece."),
        })
    for ref in trusted_refs:
        if len(references) >= 2:
            break
        if not any(normalize_key(ref) == normalize_key(item["fonte"]) for item in references):
            references.append({
                "fonte": ref,
                "ponto_cobrado": "Reconhecer a denominação oficial e as distinções centrais do tópico.",
                "alerta": "Use apenas o que estiver expresso na fonte; não crie siglas, órgãos ou competências.",
            })

    comparisons = []
    for raw in source.get("quadros_comparativos", []) if isinstance(source.get("quadros_comparativos"), list) else []:
        if not isinstance(raw, dict):
            continue
        comparison = {
            "titulo": safe_text(raw.get("titulo")),
            "item_a": safe_text(raw.get("item_a")),
            "item_b": safe_text(raw.get("item_b")),
            "diferenca_decisiva": safe_text(raw.get("diferenca_decisiva")),
        }
        if comparison["titulo"] and comparison["item_a"] and comparison["item_b"]:
            comparisons.append(comparison)

    traps = []
    for raw in source.get("pegadinhas_inss", []) if isinstance(source.get("pegadinhas_inss"), list) else []:
        if not isinstance(raw, dict):
            continue
        trap = safe_text(raw.get("armadilha"))
        avoidance = safe_text(raw.get("como_evitar"))
        if trap and avoidance:
            traps.append({"armadilha": trap, "como_evitar": avoidance})

    recall = safe_list(source.get("revisao_ativa"), 10)
    for section in sections:
        if len(recall) >= 4:
            break
        recall.append(f"Explique o núcleo de {section['titulo']} usando somente as fontes oficiais indicadas.")
    flashcards = []
    for raw in source.get("flashcards", []) if isinstance(source.get("flashcards"), list) else []:
        if not isinstance(raw, dict):
            continue
        front = safe_text(raw.get("frente"))
        back = safe_text(raw.get("verso"))
        if front and back:
            flashcards.append({"frente": front, "verso": back})
    for section in sections:
        if len(flashcards) >= 6:
            break
        flashcards.append({
            "frente": f"Qual é o núcleo de {section['titulo']}?",
            "verso": section["pontos_chave"][0] if section["pontos_chave"] else section["explicacao"][:260],
        })
    if len(flashcards) < 6:
        for section in sections:
            for point_index, point in enumerate(section.get("pontos_chave", [])[1:], start=2):
                if len(flashcards) >= 6:
                    break
                flashcards.append({
                    "frente": f"Que ponto {point_index} deve ser lembrado em {section['titulo']}?",
                    "verso": point,
                })
            if len(flashcards) >= 6:
                break

    questions = []
    for raw in source.get("questoes", []) if isinstance(source.get("questoes"), list) else []:
        if not isinstance(raw, dict):
            continue
        statement = safe_text(raw.get("enunciado"))
        alternatives = safe_list(raw.get("alternativas"), 5)
        answer = re.sub(r"[^A-E]", "", str(raw.get("resposta_correta", "")).upper())[:1]
        explanation = safe_text(raw.get("explicacao"))
        if statement and len(alternatives) == 5 and answer in LETTERS and explanation:
            questions.append({
                "enunciado": statement,
                "alternativas": alternatives,
                "resposta_correta": answer,
                "explicacao": explanation,
            })
    for section in sections:
        if len(questions) >= 3:
            break
        correct = section["pontos_chave"][0] if section["pontos_chave"] else f"O conteúdo deve seguir as fontes oficiais de {topic}."
        questions.append({
            "enunciado": f"A respeito de {section['titulo']}, assinale a alternativa correta.",
            "alternativas": [
                correct,
                "É permitido criar uma sigla quando a norma não apresenta denominação específica.",
                "Toda atividade do atendimento pode ser decidida isoladamente pelo Técnico do Seguro Social.",
                "O fluxo oficial pode ser substituído por analogia com qualquer outra política pública.",
                "A banca considera correta toda afirmação formulada com termos absolutos.",
            ],
            "resposta_correta": "A",
            "explicacao": section["explicacao"][:500],
        })

    checklist = safe_list(source.get("checklist"), 10)
    while len(checklist) < 4:
        checklist.append("Consigo distinguir denominações oficiais de termos ou siglas não previstos nas fontes.")
    next_session = safe_text(
        source.get("proxima_sessao"),
        "Revisar as fontes essenciais do tópico e resolver questões A–E, conferindo cada denominação institucional.",
    )

    result = {
        "titulo": title,
        "introducao": introduction,
        "objetivos": objectives[:6],
        "secoes": sections[:6],
        "referencias_essenciais": references[:8],
        "quadros_comparativos": comparisons[:5],
        "pegadinhas_inss": traps[:7],
        "revisao_ativa": recall[:10],
        "flashcards": flashcards[:12],
        "questoes": questions[:5],
        "checklist": checklist[:10],
        "proxima_sessao": next_session,
    }

    remaining = []
    def walk(value):
        if isinstance(value, dict):
            for child in value.values():
                walk(child)
        elif isinstance(value, list):
            for child in value:
                walk(child)
        elif isinstance(value, str):
            remaining.extend(_study_grounding_issues(value, catalog))
    walk(result)
    if remaining:
        raise RuntimeError("O controle factual bloqueou termos institucionais sem fonte segura. Gere novamente o material.")
    return result, list(dict.fromkeys(removed))


def call_ai_study_studio(prompt, mode_key="AULA", grounding=None):
    """Gera o material em duas partes menores e as combina no backend.

    A divisão evita que uma resposta longa termine antes dos blocos de revisão,
    flashcards e questões. Um prazo global protege o limite de 300 segundos da
    função, inclusive quando há retentativa e fallback.
    """
    session_deadline = time.monotonic() + 285

    def stage_budget(preferred, reserve_after=0):
        available = int(session_deadline - time.monotonic() - max(0, reserve_after))
        if available < 10:
            raise ProviderTimeoutError(
                "A sessão de geração atingiu o orçamento seguro da função antes de concluir todas as etapas."
            )
        return max(10, min(int(preferred), available))
    training_question_schema = {
        "type": "object",
        "properties": {
            "enunciado": {"type": "string"},
            "alternativas": {
                "type": "array",
                "minItems": 5,
                "maxItems": 5,
                "items": {"type": "string"},
            },
            "resposta_correta": {"type": "string", "enum": LETTERS},
            "explicacao": {"type": "string"},
        },
        "required": ["enunciado", "alternativas", "resposta_correta", "explicacao"],
        "additionalProperties": False,
    }
    section_schema = {
        "type": "object",
        "properties": {
            "titulo": {"type": "string"},
            "explicacao": {"type": "string"},
            "pontos_chave": {
                "type": "array",
                "minItems": 3,
                "maxItems": 8,
                "items": {"type": "string"},
            },
            "base_normativa": {
                "type": "array",
                "maxItems": 5,
                "items": {"type": "string"},
            },
            "distincoes_cobradas": {
                "type": "array",
                "maxItems": 5,
                "items": {"type": "string"},
            },
            "exemplo_pratico": {"type": "string"},
        },
        "required": ["titulo", "explicacao", "pontos_chave", "base_normativa", "distincoes_cobradas", "exemplo_pratico"],
        "additionalProperties": False,
    }
    core_schema = {
        "type": "object",
        "properties": {
            "titulo": {"type": "string"},
            "introducao": {"type": "string"},
            "objetivos": {"type": "array", "maxItems": 6, "items": {"type": "string"}},
            "secoes": {
                "type": "array",
                "minItems": 4 if mode_key == "AULA" else (2 if mode_key in ("REVISAO", "PLANO") else 1),
                "maxItems": 6,
                "items": section_schema,
            },
            "referencias_essenciais": {
                "type": "array",
                "minItems": 2,
                "maxItems": 8,
                "items": {
                    "type": "object",
                    "properties": {
                        "fonte": {"type": "string"},
                        "ponto_cobrado": {"type": "string"},
                        "alerta": {"type": "string"},
                    },
                    "required": ["fonte", "ponto_cobrado", "alerta"],
                    "additionalProperties": False,
                },
            },
            "quadros_comparativos": {
                "type": "array",
                "maxItems": 5,
                "items": {
                    "type": "object",
                    "properties": {
                        "titulo": {"type": "string"},
                        "item_a": {"type": "string"},
                        "item_b": {"type": "string"},
                        "diferenca_decisiva": {"type": "string"},
                    },
                    "required": ["titulo", "item_a", "item_b", "diferenca_decisiva"],
                    "additionalProperties": False,
                },
            },
            "pegadinhas_inss": {
                "type": "array",
                "maxItems": 7,
                "items": {
                    "type": "object",
                    "properties": {
                        "armadilha": {"type": "string"},
                        "como_evitar": {"type": "string"},
                    },
                    "required": ["armadilha", "como_evitar"],
                    "additionalProperties": False,
                },
            },
        },
        "required": [
            "titulo", "introducao", "objetivos", "secoes", "referencias_essenciais",
            "quadros_comparativos", "pegadinhas_inss"
        ],
        "additionalProperties": False,
    }
    practice_schema = {
        "type": "object",
        "properties": {
            "revisao_ativa": {"type": "array", "minItems": 4, "maxItems": 10, "items": {"type": "string"}},
            "flashcards": {
                "type": "array",
                "minItems": 6,
                "maxItems": 12,
                "items": {
                    "type": "object",
                    "properties": {"frente": {"type": "string"}, "verso": {"type": "string"}},
                    "required": ["frente", "verso"],
                    "additionalProperties": False,
                },
            },
            "questoes": {"type": "array", "minItems": 3, "maxItems": 5, "items": training_question_schema},
            "checklist": {"type": "array", "minItems": 4, "maxItems": 10, "items": {"type": "string"}},
            "proxima_sessao": {"type": "string"},
        },
        "required": ["revisao_ativa", "flashcards", "questoes", "checklist", "proxima_sessao"],
        "additionalProperties": False,
    }

    def text_value(value):
        return re.sub(r"\s+", " ", str(value or "")).strip()

    def text_list(value, limit):
        if not isinstance(value, list):
            return []
        return [text_value(item) for item in value if text_value(item)][:limit]

    def normalized_core(value):
        value = value if isinstance(value, dict) else {}
        sections = []
        for raw in value.get("secoes", []) if isinstance(value.get("secoes"), list) else []:
            if not isinstance(raw, dict):
                continue
            section = {
                "titulo": text_value(raw.get("titulo")),
                "explicacao": text_value(raw.get("explicacao")),
                "pontos_chave": text_list(raw.get("pontos_chave"), 8),
                "base_normativa": text_list(raw.get("base_normativa"), 5),
                "distincoes_cobradas": text_list(raw.get("distincoes_cobradas"), 5),
                "exemplo_pratico": text_value(raw.get("exemplo_pratico")),
            }
            if section["titulo"] and section["explicacao"]:
                sections.append(section)
        references = []
        for raw in value.get("referencias_essenciais", []) if isinstance(value.get("referencias_essenciais"), list) else []:
            if isinstance(raw, dict) and text_value(raw.get("fonte")):
                references.append({
                    "fonte": text_value(raw.get("fonte")),
                    "ponto_cobrado": text_value(raw.get("ponto_cobrado")),
                    "alerta": text_value(raw.get("alerta")),
                })
        comparisons = []
        for raw in value.get("quadros_comparativos", []) if isinstance(value.get("quadros_comparativos"), list) else []:
            if isinstance(raw, dict) and text_value(raw.get("titulo")):
                comparisons.append({
                    "titulo": text_value(raw.get("titulo")),
                    "item_a": text_value(raw.get("item_a")),
                    "item_b": text_value(raw.get("item_b")),
                    "diferenca_decisiva": text_value(raw.get("diferenca_decisiva")),
                })
        traps = []
        for raw in value.get("pegadinhas_inss", []) if isinstance(value.get("pegadinhas_inss"), list) else []:
            if isinstance(raw, dict) and text_value(raw.get("armadilha")):
                traps.append({
                    "armadilha": text_value(raw.get("armadilha")),
                    "como_evitar": text_value(raw.get("como_evitar")),
                })
        objectives = text_list(value.get("objetivos"), 6)
        if not objectives:
            objectives = [f"Dominar {section['titulo']}." for section in sections[:6]]
        if len(references) < 2:
            known_sources = []
            for section in sections:
                for source in section["base_normativa"]:
                    if source not in known_sources:
                        known_sources.append(source)
            for source in known_sources:
                if len(references) >= 2:
                    break
                references.append({
                    "fonte": source,
                    "ponto_cobrado": "Conferir os conceitos, competências, fluxos e limites relacionados ao tópico.",
                    "alerta": "Não inventar artigo, prazo ou atribuição além do que a fonte estabelece.",
                })
        return {
            "titulo": text_value(value.get("titulo")),
            "introducao": text_value(value.get("introducao")),
            "objetivos": objectives,
            "secoes": sections[:6],
            "referencias_essenciais": references[:8],
            "quadros_comparativos": comparisons[:5],
            "pegadinhas_inss": traps[:7],
        }

    def normalized_practice(value, core):
        value = value if isinstance(value, dict) else {}
        flashcards = []
        for raw in value.get("flashcards", []) if isinstance(value.get("flashcards"), list) else []:
            if isinstance(raw, dict) and text_value(raw.get("frente")) and text_value(raw.get("verso")):
                flashcards.append({"frente": text_value(raw.get("frente")), "verso": text_value(raw.get("verso"))})
        questions = []
        for raw in value.get("questoes", []) if isinstance(value.get("questoes"), list) else []:
            if not isinstance(raw, dict):
                continue
            alternatives = text_list(raw.get("alternativas"), 5)
            answer = text_value(raw.get("resposta_correta")).upper()
            if text_value(raw.get("enunciado")) and len(alternatives) == 5 and answer in LETTERS:
                questions.append({
                    "enunciado": text_value(raw.get("enunciado")),
                    "alternativas": alternatives,
                    "resposta_correta": answer,
                    "explicacao": text_value(raw.get("explicacao")),
                })

        recall = text_list(value.get("revisao_ativa"), 10)
        checklist = text_list(value.get("checklist"), 10)
        if len(recall) < 4:
            recall.extend(
                f"Explique, sem consultar o material, o núcleo de {section['titulo']}."
                for section in core["secoes"][: 4 - len(recall)]
            )
        if len(flashcards) < 6:
            for section in core["secoes"]:
                if len(flashcards) >= 6:
                    break
                answer = section["pontos_chave"][0] if section["pontos_chave"] else section["explicacao"][:280]
                flashcards.append({"frente": f"Qual é o ponto central de {section['titulo']}?", "verso": answer})
        if len(checklist) < 4:
            checklist.extend(
                f"Consigo explicar {section['titulo']} e distinguir suas pegadinhas principais."
                for section in core["secoes"][: 4 - len(checklist)]
            )
        return {
            "revisao_ativa": recall[:10],
            "flashcards": flashcards[:12],
            "questoes": questions[:5],
            "checklist": checklist[:10],
            "proxima_sessao": text_value(value.get("proxima_sessao")) or "Revisar as fontes essenciais e resolver questões A–E do mesmo tópico, registrando as distinções que ainda causarem erro.",
        }

    grounding = grounding if isinstance(grounding, dict) else {}
    authorized_terms = grounding.get("prompt_terms", grounding.get("trusted_terms", []))
    authorized_references = grounding.get("trusted_references", [])
    pdf_excerpt = str(grounding.get("pdf_excerpt", "") or "")[:9_000]
    pdf_name = str(grounding.get("pdf_name", "") or "")[:180]
    pdf_rules = f"""

EDITAL EM PDF ENVIADO PELO ESTUDANTE — FONTE PRIORITÁRIA:
Arquivo: {pdf_name or 'não enviado'}
{pdf_excerpt or 'Nenhum PDF foi enviado; use a matriz e as fontes autorizadas já fornecidas.'}

REGRAS PARA O PDF:
- Quando houver PDF, use apenas trechos relacionados à matéria e ao tópico solicitados.
- Preserve a nomenclatura, o recorte e o nível de escolaridade apresentados no documento.
- Não complete lacunas do PDF com nomes, números, prazos, programas ou siglas inventados.
- Se o PDF e a matriz interna divergirem, priorize o texto do PDF para o conteúdo cobrado, mantendo o foco no cargo selecionado.
"""
    grounding_rules = f"""

CONTROLE FACTUAL OBRIGATÓRIO:
- Base fechada: use denominações institucionais, sistemas, programas, benefícios, serviços, órgãos e siglas somente quando constarem no VOCABULÁRIO AUTORIZADO, nas FONTES AUTORIZADAS ou no tópico solicitado.
- É proibido criar sigla para resumir expressão genérica. Não use SIA-S, SIAS, “Sistema de Informação da Assistência Social” ou qualquer variante não fornecida.
- Na primeira ocorrência de uma sigla, use a expansão canônica. Não troque a expansão de RGPS, LOAS, RGPS, CNAS, INSS, CRPS, CNIS, CTC, RMI, BPC ou outras siglas oficiais.
- Se uma informação específica não puder ser sustentada pela base fornecida, omita-a ou formule-a sem nome, número, prazo ou atribuição inventada.
- Não transforme “vigilância socioassistencial”, “registro” ou “sistema de informação” em nome próprio de plataforma.
- Cada item de base_normativa e referencias_essenciais deve corresponder literalmente ou de forma inequívoca a uma FONTE AUTORIZADA.
VOCABULÁRIO AUTORIZADO: {json.dumps(authorized_terms, ensure_ascii=False, separators=(',', ':'))}
FONTES AUTORIZADAS: {json.dumps(authorized_references, ensure_ascii=False, separators=(',', ':'))}
"""

    core_prompt = prompt + grounding_rules + pdf_rules + """

FORMATO DA PARTE 1 — CONTEÚDO PRINCIPAL:
Entregue somente um objeto JSON com exatamente estas chaves: titulo, introducao, objetivos, secoes, referencias_essenciais, quadros_comparativos e pegadinhas_inss.
Cada item de secoes deve conter: titulo, explicacao, pontos_chave, base_normativa, distincoes_cobradas e exemplo_pratico.
Não gere flashcards ou questões nesta parte. As quantidades desses itens serão cumpridas na Parte 2. Use o espaço para aprofundar teoria, normas, fluxos, limites e distinções.
"""

    try:
        core_raw, core_key, core_model, core_provider, core_fallback, core_warning = _call_ai_structured(
            core_prompt,
            "inss_ai_study_core_v7_grounded",
            core_schema,
            0.08,
            OPENAI_CORE_MAX_TOKENS,
            OPENAI_REASONING_DEFAULT,
            timeout_seconds=stage_budget(OPENAI_CORE_BUDGET_SECONDS, reserve_after=135),
            max_attempts=1,
            openai_attempts=OPENAI_MAX_ATTEMPTS,
        )
    except StructuredOutputError as exc:
        candidate = normalized_core(exc.failed_generation)
        required_sections = 4 if mode_key == "AULA" else (2 if mode_key in ("REVISAO", "PLANO") else 1)
        if candidate["titulo"] and len(candidate["secoes"]) >= required_sections and len(candidate["referencias_essenciais"]) >= 2:
            core_raw, core_key, core_model = candidate, (exc.key_index or 0) + 1, GROQ_MODEL
            core_provider, core_fallback = "groq", True
            core_warning = "Aviso: a OpenAI principal não concluiu a geração; esta parte foi gerada pela reserva Groq."
        else:
            preferred = ((exc.key_index or 0) + 1) % len(GROQ_API_KEYS) if GROQ_API_KEYS else None
            core_raw, core_key, core_model, core_provider, core_fallback, core_warning = _call_ai_structured(
                core_prompt,
                "inss_ai_study_core_json_v7_grounded",
                core_schema,
                0.06,
                OPENAI_CORE_MAX_TOKENS,
                OPENAI_REASONING_DEFAULT,
                timeout_seconds=stage_budget(42, reserve_after=135),
                max_attempts=1,
                response_mode="json_object",
                openai_attempts=0,
                preferred_key_index=preferred,
            )

    core = normalized_core(core_raw)
    required_sections = 4 if mode_key == "AULA" else (2 if mode_key in ("REVISAO", "PLANO") else 1)
    if not core["titulo"] or len(core["secoes"]) < required_sections or len(core["referencias_essenciais"]) < 2:
        raise RuntimeError("A IA não retornou a parte teórica da aula de forma completa e aproveitável.")

    compact_base = {
        "titulo": core["titulo"],
        "introducao": core["introducao"][:700],
        "objetivos": core["objetivos"],
        "secoes": [
            {
                "titulo": section["titulo"],
                "pontos_chave": section["pontos_chave"][:5],
                "distincoes_cobradas": section["distincoes_cobradas"][:4],
            }
            for section in core["secoes"]
        ],
        "referencias": [item["fonte"] for item in core["referencias_essenciais"]],
        "pegadinhas": core["pegadinhas_inss"][:5],
    }
    practice_prompt = f"""
Você é a etapa de fixação da Central de Estudos IA para o concurso INSS, Técnico do Seguro Social, cargo de Técnico, nível médio, banca FCC/FGV.
Com base no material abaixo, produza um kit de estudo aprofundado e fiel. Não introduza assunto novo nem invente norma.
Use apenas os nomes, siglas e fontes já existentes no MATERIAL-BASE e no VOCABULÁRIO AUTORIZADO.
É proibido criar plataforma, sistema, programa, benefício, órgão ou sigla para preencher lacuna.
VOCABULÁRIO AUTORIZADO: {json.dumps(authorized_terms, ensure_ascii=False, separators=(',', ':'))}

MATERIAL-BASE:
{json.dumps(compact_base, ensure_ascii=False, separators=(',', ':'))}

FORMATO DA PARTE 2 — FIXAÇÃO E TREINO:
Entregue somente um objeto JSON com exatamente estas chaves: revisao_ativa, flashcards, questoes, checklist e proxima_sessao.
- revisao_ativa: 6 a 10 perguntas de recuperação sobre conceitos, fluxos, competências, limites e distinções.
- flashcards: 8 a 12 cartões substanciais, sem repetir literalmente as perguntas.
- questoes: 3 a 5 questões inéditas de múltipla escolha A–E, com uma única correta e explicação da distinção decisiva.
- checklist: 5 a 10 critérios verificáveis de domínio.
- proxima_sessao: próximo passo concreto, fonte e tipo de questão.
""".strip()

    preferred_practice_key = (core_key % len(GROQ_API_KEYS)) if GROQ_API_KEYS else None
    try:
        practice_raw, practice_key, practice_model, practice_provider, practice_fallback, practice_warning = _call_ai_structured(
            practice_prompt,
            "inss_ai_study_practice_v7_grounded",
            practice_schema,
            0.12,
            OPENAI_PRACTICE_MAX_TOKENS,
            OPENAI_REASONING_DEFAULT,
            timeout_seconds=stage_budget(OPENAI_PRACTICE_BUDGET_SECONDS, reserve_after=50),
            max_attempts=1,
            openai_attempts=OPENAI_MAX_ATTEMPTS,
            preferred_key_index=preferred_practice_key,
        )
    except StructuredOutputError as exc:
        failed = exc.failed_generation if isinstance(exc.failed_generation, dict) else {}
        raw_recall = failed.get("revisao_ativa") if isinstance(failed.get("revisao_ativa"), list) else []
        raw_flashcards = failed.get("flashcards") if isinstance(failed.get("flashcards"), list) else []
        raw_questions = failed.get("questoes") if isinstance(failed.get("questoes"), list) else []
        partial = normalized_practice(failed, core)
        if len(raw_recall) >= 4 and len(raw_flashcards) >= 6 and len(raw_questions) >= 3:
            practice_raw, practice_key, practice_model = partial, (exc.key_index or 0) + 1, GROQ_MODEL
            practice_provider, practice_fallback = "groq", True
            practice_warning = "Aviso: a OpenAI principal não concluiu a geração; esta parte foi gerada pela reserva Groq."
        else:
            preferred = ((exc.key_index or preferred_practice_key or 0) + 1) % len(GROQ_API_KEYS) if GROQ_API_KEYS else None
            practice_raw, practice_key, practice_model, practice_provider, practice_fallback, practice_warning = _call_ai_structured(
                practice_prompt,
                "inss_ai_study_practice_json_v7_grounded",
                practice_schema,
                0.10,
                OPENAI_PRACTICE_MAX_TOKENS,
                OPENAI_REASONING_DEFAULT,
                timeout_seconds=stage_budget(38, reserve_after=5),
                max_attempts=1,
                response_mode="json_object",
                openai_attempts=0,
                preferred_key_index=preferred,
            )

    practice = normalized_practice(practice_raw, core)
    merged = {**core, **practice}
    if not merged["titulo"] or not merged["secoes"]:
        raise RuntimeError("A IA não retornou um material de estudo aproveitável.")
    grounded, _removed_grounding_issues = enforce_study_grounding(merged, grounding, mode_key)
    providers = {core_provider, practice_provider}
    provider = core_provider if len(providers) == 1 else "misto"
    fallback_active = bool(core_fallback or practice_fallback or "groq" in providers)
    warnings = [item for item in (core_warning, practice_warning) if item]
    provider_warning = warnings[0] if warnings else ""
    if provider == "misto":
        reasons = []
        for warning in warnings:
            clean = re.sub(r"^Aviso:\s*", "", warning).strip()
            clean = re.sub(r";\s*este conteúdo foi gerado pela reserva Groq\.?$", "", clean, flags=re.I)
            if clean and clean not in reasons:
                reasons.append(clean)
        detail = "; ".join(reasons) if reasons else "a OpenAI principal não concluiu uma das etapas"
        provider_warning = f"Aviso: parte do material usou a reserva Groq porque {detail}."
    models = []
    for model in (core_model, practice_model):
        if model and model not in models:
            models.append(model)
    return grounded, practice_key or core_key, " + ".join(models), provider, fallback_active, provider_warning


class RateLimitError(Exception):
    def __init__(self, message, retry_after=60):
        super().__init__(message)
        self.retry_after = max(1, int(retry_after))


def _consume_ai_rate_limit(client_fingerprint):
    now = int(time.time())
    minute = now // 60
    day = now // 86400
    minute_key = (client_fingerprint, "minute", minute)
    day_key = (client_fingerprint, "day", day)
    with _AI_RATE_LOCK:
        # Limpeza pequena e oportunista para não acumular memória em processos quentes.
        if len(_AI_RATE_BUCKETS) > 2000:
            valid_minute = minute - 2
            valid_day = day - 1
            stale = [
                key for key in _AI_RATE_BUCKETS
                if (key[1] == "minute" and key[2] < valid_minute)
                or (key[1] == "day" and key[2] < valid_day)
            ]
            for key in stale:
                _AI_RATE_BUCKETS.pop(key, None)

        minute_count = _AI_RATE_BUCKETS.get(minute_key, 0)
        day_count = _AI_RATE_BUCKETS.get(day_key, 0)
        if minute_count >= AI_REQUESTS_PER_MINUTE:
            raise RateLimitError("Muitas solicitações à IA em pouco tempo. Aguarde alguns segundos.", 60 - (now % 60))
        if day_count >= AI_REQUESTS_PER_DAY:
            raise RateLimitError("Limite diário de proteção do INSS IA atingido neste dispositivo.", 86400 - (now % 86400))
        _AI_RATE_BUCKETS[minute_key] = minute_count + 1
        _AI_RATE_BUCKETS[day_key] = day_count + 1


def _consume_auth_rate_limit(client_fingerprint):
    now = int(time.time())
    window = now // 600
    key = (client_fingerprint, window)
    with _AUTH_RATE_LOCK:
        if len(_AUTH_RATE_BUCKETS) > 2000:
            stale_keys = [item for item in _AUTH_RATE_BUCKETS if item[1] < window - 1]
            for stale_key in stale_keys:
                _AUTH_RATE_BUCKETS.pop(stale_key, None)
        attempts = _AUTH_RATE_BUCKETS.get(key, 0)
        if attempts >= AUTH_REQUESTS_PER_TEN_MINUTES:
            raise RateLimitError(
                "Muitas tentativas de acesso. Aguarde alguns minutos e tente novamente.",
                600 - (now % 600),
            )
        _AUTH_RATE_BUCKETS[key] = attempts + 1


class handler(BaseHTTPRequestHandler):
    def log_message(self, *_args):
        return

    def _common_headers(self, content_type="application/json; charset=utf-8"):
        self.send_header("Content-Type", content_type)
        self.send_header("Access-Control-Allow-Origin", ALLOWED_ORIGIN)
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "same-origin")

    def _send_json(self, data, status=200, extra_headers=None):
        raw = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        self.send_response(status)
        self._common_headers()
        if extra_headers:
            for name, value in extra_headers.items():
                self.send_header(name, value)
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def _send_binary(self, raw, content_type="application/octet-stream", status=200, extra_headers=None):
        payload = bytes(raw or b"")
        self.send_response(status)
        self._common_headers(content_type)
        if extra_headers:
            for name, value in extra_headers.items():
                self.send_header(name, str(value))
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def _send_gzip(self, data, filename):
        raw = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        compressed = gzip.compress(raw, compresslevel=7)
        self.send_response(200)
        self._common_headers("application/gzip")
        self.send_header("Content-Disposition", f'attachment; filename="{filename}"')
        self.send_header("Content-Length", str(len(compressed)))
        self.end_headers()
        self.wfile.write(compressed)

    def _send_static(self, request_path="/index.html"):
        # Fallback robusto: caso a Vercel encaminhe a raiz ou um arquivo estático
        # para a função Python, a própria função devolve a interface em vez de
        # tentar autenticar uma requisição de navegação.
        path = request_path.split("?", 1)[0] or "/index.html"
        if path in {"/", "/api", "/api/", "/api/index", "/api/index.py"}:
            path = "/index.html"

        allowed_exact = {
            "/index.html", "/manifest.json", "/sw.js",
            "/icon-192.png", "/icon-512.png",
        }
        if path not in allowed_exact and not path.startswith("/assets/"):
            path = "/index.html"

        relative = path.lstrip("/")
        file_path = os.path.abspath(os.path.join(ROOT_DIR, relative))
        if not file_path.startswith(ROOT_DIR + os.sep) or not os.path.isfile(file_path):
            self._send_json({"success": False, "error": "Arquivo da interface não encontrado."}, 404)
            return

        content_type, _ = mimetypes.guess_type(file_path)
        if relative.endswith(".js"):
            content_type = "application/javascript"
        elif relative.endswith(".json"):
            content_type = "application/json"
        elif relative.endswith(".webmanifest"):
            content_type = "application/manifest+json"
        content_type = content_type or "application/octet-stream"
        if content_type.startswith("text/") or content_type in {"application/javascript", "application/json", "application/manifest+json"}:
            content_type += "; charset=utf-8"

        with open(file_path, "rb") as file:
            raw = file.read()
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "same-origin")
        if relative == "index.html" or relative == "sw.js":
            self.send_header("Cache-Control", "no-cache, no-store, must-revalidate")
        else:
            self.send_header("Cache-Control", "public, max-age=3600")
        self.end_headers()
        self.wfile.write(raw)

    def _read_json(self):
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length <= 0:
            return {}
        if length > 4_400_000:
            raise ValueError("Corpo da requisição excede o limite permitido.")
        return json.loads(self.rfile.read(length).decode("utf-8"))

    def _client_fingerprint(self):
        forwarded = str(self.headers.get("X-Forwarded-For", "")).split(",", 1)[0].strip()
        ip = forwarded or (self.client_address[0] if self.client_address else "unknown")
        user_agent = str(self.headers.get("User-Agent", ""))[:240]
        digest = hmac.new(APP_SECRET.encode("utf-8"), f"{ip}|{user_agent}".encode("utf-8"), hashlib.sha256)
        return digest.hexdigest()[:32]

    def _protect_same_origin(self):
        origin = str(self.headers.get("Origin", "")).strip()
        host = str(self.headers.get("X-Forwarded-Host") or self.headers.get("Host") or "").strip().lower()
        if origin and host:
            origin_host = urlparse(origin).netloc.lower()
            if origin_host and origin_host != host:
                raise PermissionError("Origem não autorizada.")

    def _protect_ai_endpoint(self):
        self._protect_same_origin()
        _consume_ai_rate_limit(self._client_fingerprint())

    def _user(self):
        header = self.headers.get("Authorization", "")
        if not header.startswith("Bearer "):
            raise PermissionError("Autenticação necessária.")
        return verify_token(header[7:].strip())

    def _admin(self):
        user = self._user()
        if not user.get("admin"):
            raise PermissionError("Acesso restrito ao administrador.")
        return user

    def do_OPTIONS(self):
        self.send_response(204)
        self._common_headers()
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        params = parse_qs(parsed.query)
        action = params.get("action", [""])[0]

        # Requisições de navegação sem `action` devem abrir a aplicação.
        # Isso também mantém compatibilidade com o backend original do Cloud,
        # que servia o index.html pela própria função quando necessário.
        if not action:
            self._send_static(parsed.path)
            return

        try:
            if action == "edital_link_meta":
                self._protect_same_origin()
                meta = inspect_public_pdf_resource(params.get("url", [""])[0])
                self._send_json({"success": True, **meta})
                return

            if action == "edital_link_chunk":
                self._protect_same_origin()
                raw, final_url, total_bytes, content_range = download_public_pdf_range(
                    params.get("url", [""])[0],
                    params.get("start", ["0"])[0],
                    params.get("end", ["0"])[0],
                )
                headers = {
                    "Accept-Ranges": "bytes",
                    "X-Edital-Final-Url": final_url[:1200],
                }
                if content_range:
                    headers["Content-Range"] = content_range
                elif total_bytes:
                    headers["X-Edital-Total-Bytes"] = str(total_bytes)
                self._send_binary(raw, "application/pdf", 206, headers)
                return

            if action == "health":
                self._send_json({
                    "success": True,
                    "configured": bool(DB_URL and APP_SECRET),
                    "database_configured": bool(DB_URL),
                    "database_source": "environment" if os.environ.get("SUPABASE_DB_URL") or os.environ.get("DATABASE_URL") else "missing",
                    "session_secret_configured": bool(APP_SECRET),
                    "session_secret_source": "environment" if os.environ.get("APP_SECRET") else "missing",
                    "ai_provider": "openai_primary_groq_backup",
                    "openai_configured": bool(OPENAI_API_KEY),
                    "openai_model": OPENAI_MODEL,
                    "openai_key_storage": OPENAI_KEY_SOURCE,
                    "openai_reasoning_effort": OPENAI_REASONING_DEFAULT,
                    "openai_max_attempts": OPENAI_MAX_ATTEMPTS,
                    "openai_core_max_tokens": OPENAI_CORE_MAX_TOKENS,
                    "openai_practice_max_tokens": OPENAI_PRACTICE_MAX_TOKENS,
                    "openai_core_budget_seconds": OPENAI_CORE_BUDGET_SECONDS,
                    "openai_practice_budget_seconds": OPENAI_PRACTICE_BUDGET_SECONDS,
                    "groq_configured": bool(GROQ_API_KEYS),
                    "groq_key_count": len(GROQ_API_KEYS),
                    "groq_key_storage": "environment" if GROQ_API_KEYS else "missing",
                    "model": OPENAI_MODEL if OPENAI_API_KEY else GROQ_MODEL,
                })
                return

            # Endpoint público e somente leitura usado pela interface original do INSS-FINAL.
            if action == "banco_publico":
                cursor_after = max(0, int(params.get("cursor", [0])[0] or 0))
                limit = max(1, min(500, int(params.get("limit", [300])[0] or 300)))
                schema_ready = ensure_question_profile_schema()
                questions = []
                scan_cursor = cursor_after
                exhausted = False
                strict_profile_count = 0
                legacy_profile_count = 0
                reserve_count = 0

                # Lotes maiores compensam a retirada de questões fora do edital ou
                # com perfil de cobrança superior. O formato da resposta permanece
                # idêntico ao esperado pelo INSS-FINAL.
                with db_cursor() as (_conn, cursor):
                    for _round in range(12):
                        if len(questions) >= limit:
                            break
                        fetch_size = min(600, max(120, (limit - len(questions)) * 5))
                        if schema_ready:
                            cursor.execute("""
                                SELECT q.id, q.enunciado, q.alternativas, q.resposta_correta, q.explicacoes,
                                       a.id, a.nome, c.id, c.nome,
                                       q.cargo_codigo, q.escolaridade, q.perfil_cobranca,
                                       COALESCE(q.status_adequacao, 'pendente'), q.item_edital
                                FROM inss_questoes q
                                JOIN inss_assuntos a ON a.id = q.assunto_id
                                JOIN inss_categorias c ON c.id = a.categoria_id
                                WHERE q.id > %s
                                  AND LOWER(c.nome) NOT IN (%s, %s)
                                  AND LOWER(REPLACE(COALESCE(q.status_adequacao, 'pendente'), '_', ' ')) NOT IN
                                      ('fora do edital', 'fora edital', 'rejeitada nivel superior',
                                       'inativa', 'bloqueada')
                                ORDER BY q.id ASC
                                LIMIT %s
                            """, (scan_cursor, *EXCLUDED_CATEGORIES, fetch_size))
                        else:
                            cursor.execute("""
                                SELECT q.id, q.enunciado, q.alternativas, q.resposta_correta, q.explicacoes,
                                       a.id, a.nome, c.id, c.nome
                                FROM inss_questoes q
                                JOIN inss_assuntos a ON a.id = q.assunto_id
                                JOIN inss_categorias c ON c.id = a.categoria_id
                                WHERE q.id > %s
                                  AND LOWER(c.nome) NOT IN (%s, %s)
                                ORDER BY q.id ASC
                                LIMIT %s
                            """, (scan_cursor, *EXCLUDED_CATEGORIES, fetch_size))
                        rows = cursor.fetchall()
                        if not rows:
                            exhausted = True
                            break

                        for row in rows:
                            scan_cursor = int(row[0])
                            stored_status = row[12] if schema_ready else "pendente"
                            stored_profile = row[11] if schema_ready else None
                            is_strict_profile = (
                                normalize_key(stored_profile)
                                == normalize_key(INSS_PROFILE_VERSION)
                            )
                            compatible, _reason, profile = question_level_assessment(
                                row[1],
                                row[2],
                                row[4],
                                row[8],
                                row[6],
                                stored_status,
                                answer=row[3],
                                quality_level="published" if is_strict_profile else "legacy_preserved",
                            )
                            if not compatible:
                                continue
                            questions.append({
                                "id": row[0],
                                "enunciado": row[1],
                                "alternativas": normalize_options(row[2]),
                                "resposta_correta": normalize_answer(row[3]),
                                "explicacoes": normalize_explanations(row[4]),
                                "assunto_id": row[5],
                                "assunto": profile["assunto"] if profile else row[6],
                                "categoria_id": row[7],
                                "categoria": profile["categoria"] if profile else row[8],
                                "cargo_codigo": None,
                                "escolaridade": "nivel_medio",
                                "perfil_cobranca": (
                                    INSS_PROFILE_VERSION
                                    if is_strict_profile
                                    else LEGACY_QUESTION_PROFILE_VERSION
                                ),
                                "item_edital": (row[13] if schema_ready else None) or (profile["item_edital"] if profile else None),
                            })
                            if is_strict_profile:
                                strict_profile_count += 1
                            else:
                                legacy_profile_count += 1
                            if len(questions) >= limit:
                                break

                        if len(rows) < fetch_size:
                            exhausted = True
                            break

                    if exhausted:
                        has_more = False
                    else:
                        cursor.execute("SELECT EXISTS(SELECT 1 FROM inss_questoes WHERE id > %s)", (scan_cursor,))
                        has_more = bool(cursor.fetchone()[0])

                # Quando não existem mais registros no PostgreSQL, a reserva editorial
                # completa o endpoint. Se a última página do banco vier exatamente cheia,
                # mantemos `has_more` para abrir uma página adicional só com a reserva.
                # Nenhuma questão real é pulada porque o cursor só avança para os IDs altos
                # da reserva depois de o banco ter sido comprovadamente esgotado.
                if not has_more:
                    existing_ids = {int(question["id"]) for question in questions}
                    reserve_candidates = [
                        question for question in get_official_specific_reserve(cursor_after=cursor_after)
                        if int(question["id"]) not in existing_ids
                    ]
                    available_slots = max(0, limit - len(questions))
                    appended_reserve = reserve_candidates[:available_slots]
                    questions.extend(appended_reserve)
                    reserve_count += len(appended_reserve)
                    if appended_reserve:
                        scan_cursor = max(scan_cursor, int(appended_reserve[-1]["id"]))
                    if len(reserve_candidates) > len(appended_reserve):
                        has_more = True

                self._send_json({
                    "success": True,
                    "questoes": questions,
                    "next_cursor": scan_cursor if has_more else None,
                    "has_more": has_more,
                    "scope": "Técnico do Seguro Social - cargo de Técnico - nivel medio",
                    "perfil": INSS_PROFILE_VERSION,
                    "filtro_nivel_ativo": True,
                    "perfis_publicados": {
                        "geradas_controle_rigoroso": strict_profile_count,
                        "legado_preservado": legacy_profile_count,
                        "reserva_editorial": reserve_count,
                    },
                })
                return

            user = self._user()
            user_id = int(user["uid"])

            if action == "session":
                username = str(user["username"])
                self._send_json({
                    "success": True,
                    "user": {
                        "id": user_id,
                        "username": username,
                        "is_admin": bool(user.get("admin")),
                    },
                })
                return

            if action == "progresso":
                ensure_user_progress_schema()
                with db_cursor() as (_conn, cursor):
                    cursor.execute("""
                        SELECT dados, revisao, atualizado_em
                        FROM inss_progresso_usuarios
                        WHERE usuario_id = %s
                        LIMIT 1
                    """, (user_id,))
                    row = cursor.fetchone()

                if not row:
                    self._send_json({
                        "success": True,
                        "exists": False,
                        "progress": {"version": 2},
                        "revision": 0,
                        "updated_at": None,
                    })
                    return

                progress = json_value(row[0], {})
                self._send_json({
                    "success": True,
                    "exists": True,
                    "progress": progress if isinstance(progress, dict) else {"version": 2},
                    "revision": int(row[1] or 0),
                    "updated_at": row[2].isoformat() if row[2] else None,
                })
                return

            if action == "categorias":
                with db_cursor() as (conn, cursor):
                    cursor.execute("""
                        SELECT c.id, c.nome, COUNT(DISTINCT a.id), COUNT(DISTINCT q.id)
                        FROM inss_categorias c
                        LEFT JOIN inss_assuntos a ON a.categoria_id = c.id
                        LEFT JOIN inss_questoes q ON q.assunto_id = a.id
                        WHERE LOWER(c.nome) NOT IN (%s, %s)
                        GROUP BY c.id, c.nome ORDER BY c.id ASC
                    """, EXCLUDED_CATEGORIES)
                    rows = cursor.fetchall()
                self._send_json({"success": True, "categorias": [
                    {"id": row[0], "nome": row[1], "assuntos": row[2], "questoes": row[3]} for row in rows
                ]})
                return

            if action == "assuntos":
                with db_cursor() as (conn, cursor):
                    cursor.execute("""
                        SELECT a.id, a.nome, a.categoria_id, c.nome, COUNT(q.id)
                        FROM inss_assuntos a
                        JOIN inss_categorias c ON c.id = a.categoria_id
                        LEFT JOIN inss_questoes q ON q.assunto_id = a.id
                        WHERE LOWER(c.nome) NOT IN (%s, %s)
                        GROUP BY a.id, a.nome, a.categoria_id, c.nome
                        ORDER BY c.id, a.id
                    """, EXCLUDED_CATEGORIES)
                    rows = cursor.fetchall()
                self._send_json({"success": True, "assuntos": [
                    {"id": row[0], "nome": row[1], "categoria_id": row[2], "categoria": row[3], "total": row[4]}
                    for row in rows
                ]})
                return

            if action == "stats_geral":
                with db_cursor() as (conn, cursor):
                    cursor.execute("""
                        SELECT COUNT(*)
                        FROM inss_questoes q
                        JOIN inss_assuntos a ON a.id = q.assunto_id
                        JOIN inss_categorias c ON c.id = a.categoria_id
                        WHERE LOWER(c.nome) NOT IN (%s, %s)
                    """, EXCLUDED_CATEGORIES)
                    total = cursor.fetchone()[0]
                    cursor.execute("""
                        SELECT COUNT(DISTINCT r.questao_id),
                               COUNT(DISTINCT r.questao_id) FILTER (WHERE r.correta = TRUE)
                        FROM inss_respostas r
                        JOIN inss_questoes q ON q.id = r.questao_id
                        JOIN inss_assuntos a ON a.id = q.assunto_id
                        JOIN inss_categorias c ON c.id = a.categoria_id
                        WHERE r.usuario_id = %s
                          AND LOWER(c.nome) NOT IN (%s, %s)
                    """, (user_id, *EXCLUDED_CATEGORIES))
                    answered, correct = cursor.fetchone()
                self._send_json({
                    "success": True,
                    "total_questoes": total or 0,
                    "total_respondidas": answered or 0,
                    "total_acertos": correct or 0,
                })
                return

            if action == "dashboard":
                category_id = int(params.get("categoria_id", [0])[0])
                with db_cursor() as (conn, cursor):
                    cursor.execute("""
                        SELECT a.id, a.nome,
                               COUNT(DISTINCT q.id) AS total,
                               COUNT(DISTINCT r.questao_id) AS respondidas,
                               COUNT(DISTINCT r.questao_id) FILTER (WHERE r.correta = TRUE) AS acertos
                        FROM inss_assuntos a
                        JOIN inss_categorias c ON c.id = a.categoria_id
                        LEFT JOIN inss_questoes q ON q.assunto_id = a.id
                        LEFT JOIN inss_respostas r ON r.questao_id = q.id AND r.usuario_id = %s
                        WHERE a.categoria_id = %s
                          AND LOWER(c.nome) NOT IN (%s, %s)
                        GROUP BY a.id, a.nome ORDER BY a.id
                    """, (user_id, category_id, *EXCLUDED_CATEGORIES))
                    rows = cursor.fetchall()
                self._send_json({"success": True, "assuntos": [
                    {"id": row[0], "nome": row[1], "total": row[2] or 0, "respondidas": row[3] or 0, "acertos": row[4] or 0}
                    for row in rows if (row[2] or 0) > 0
                ]})
                return

            if action == "questoes":
                topic_id = int(params.get("assunto_id", [0])[0])
                with db_cursor() as (conn, cursor):
                    cursor.execute("""
                        SELECT a.nome
                        FROM inss_assuntos a
                        JOIN inss_categorias c ON c.id = a.categoria_id
                        WHERE a.id = %s AND LOWER(c.nome) NOT IN (%s, %s)
                    """, (topic_id, *EXCLUDED_CATEGORIES))
                    topic = cursor.fetchone()
                    if not topic:
                        raise ValueError("Assunto indisponível para Técnico do Seguro Social — cargo de Técnico.")
                    cursor.execute("""
                        SELECT q.id, q.enunciado, q.alternativas, q.resposta_correta, q.explicacoes,
                               latest.resposta_dada, latest.correta
                        FROM inss_questoes q
                        LEFT JOIN LATERAL (
                            SELECT r.resposta_dada, r.correta
                            FROM inss_respostas r
                            WHERE r.questao_id = q.id AND r.usuario_id = %s
                            ORDER BY r.id DESC LIMIT 1
                        ) latest ON TRUE
                        WHERE q.assunto_id = %s ORDER BY q.id
                    """, (user_id, topic_id))
                    rows = cursor.fetchall()
                questions = []
                for row in rows:
                    questions.append({
                        "id": row[0],
                        "enunciado": row[1],
                        "alternativas": normalize_options(row[2]),
                        "resposta_correta": normalize_answer(row[3]),
                        "explicacoes": normalize_explanations(row[4]),
                        "resposta_usuario": None if row[5] is None else {"resposta_dada": normalize_answer(row[5]), "correta": bool(row[6])},
                    })
                self._send_json({"success": True, "assunto_nome": topic[0] if topic else "Assunto", "questoes": questions})
                return

            if action == "erros":
                with db_cursor() as (conn, cursor):
                    cursor.execute("""
                        WITH latest AS (
                            SELECT DISTINCT ON (questao_id)
                                   id, questao_id, resposta_dada, correta
                            FROM inss_respostas
                            WHERE usuario_id = %s
                            ORDER BY questao_id, id DESC
                        )
                        SELECT q.id, q.assunto_id, q.enunciado, q.resposta_correta,
                               r.resposta_dada, a.nome, c.nome, r.id
                        FROM latest r
                        JOIN inss_questoes q ON q.id = r.questao_id
                        JOIN inss_assuntos a ON a.id = q.assunto_id
                        JOIN inss_categorias c ON c.id = a.categoria_id
                        WHERE r.correta = FALSE
                          AND LOWER(c.nome) NOT IN (%s, %s)
                        ORDER BY r.id DESC
                    """, (user_id, *EXCLUDED_CATEGORIES))
                    rows = cursor.fetchall()
                self._send_json({"success": True, "questoes": [
                    {"id": row[0], "assunto_id": row[1], "enunciado": row[2], "resposta_correta": normalize_answer(row[3]),
                     "resposta_dada": normalize_answer(row[4]), "assunto": row[5], "categoria": row[6]}
                    for row in rows
                ]})
                return

            if action == "buscar":
                query = params.get("q", [""])[0].strip()
                if len(query) < 2:
                    raise ValueError("Digite ao menos dois caracteres.")
                term = f"%{query[:120]}%"
                with db_cursor() as (conn, cursor):
                    cursor.execute("""
                        SELECT q.id, q.assunto_id, q.enunciado, q.alternativas, a.nome, c.nome
                        FROM inss_questoes q
                        JOIN inss_assuntos a ON a.id = q.assunto_id
                        JOIN inss_categorias c ON c.id = a.categoria_id
                        WHERE (q.enunciado ILIKE %s OR a.nome ILIKE %s OR c.nome ILIKE %s)
                          AND LOWER(c.nome) NOT IN (%s, %s)
                        ORDER BY q.id DESC LIMIT 100
                    """, (term, term, term, *EXCLUDED_CATEGORIES))
                    rows = cursor.fetchall()
                self._send_json({"success": True, "resultados": [
                    {"id": row[0], "assunto_id": row[1], "enunciado": row[2], "alternativas": normalize_options(row[3]), "assunto": row[4], "categoria": row[5]}
                    for row in rows
                ]})
                return

            if action == "exportar":
                self._admin()
                with db_cursor() as (conn, cursor):
                    cursor.execute("""
                        SELECT c.id, c.nome
                        FROM inss_categorias c
                        WHERE LOWER(c.nome) NOT IN (%s, %s)
                        ORDER BY c.id
                    """, EXCLUDED_CATEGORIES)
                    categories = [{"id": row[0], "nome": row[1]} for row in cursor.fetchall()]
                    cursor.execute("""
                        SELECT a.id, a.categoria_id, a.nome, a.pdf_path, a.start_page, a.end_page
                        FROM inss_assuntos a
                        JOIN inss_categorias c ON c.id = a.categoria_id
                        WHERE LOWER(c.nome) NOT IN (%s, %s)
                        ORDER BY a.id
                    """, EXCLUDED_CATEGORIES)
                    topics = [{"id": r[0], "categoria_id": r[1], "nome": r[2], "pdf_path": r[3], "start_page": r[4], "end_page": r[5]} for r in cursor.fetchall()]
                    cursor.execute("""
                        SELECT q.id, q.assunto_id, q.enunciado, q.alternativas, q.resposta_correta, q.explicacoes
                        FROM inss_questoes q
                        JOIN inss_assuntos a ON a.id = q.assunto_id
                        JOIN inss_categorias c ON c.id = a.categoria_id
                        WHERE LOWER(c.nome) NOT IN (%s, %s)
                        ORDER BY q.id
                    """, EXCLUDED_CATEGORIES)
                    questions = [{"id": r[0], "assunto_id": r[1], "enunciado": r[2], "alternativas": normalize_options(r[3]), "resposta_correta": normalize_answer(r[4]), "explicacoes": normalize_explanations(r[5])} for r in cursor.fetchall()]
                self._send_gzip({"version": 2, "exported_at": int(time.time()), "categorias": categories, "assuntos": topics, "questoes": questions}, "inss-tss-cloud-backup.json.gz")
                return

            self._send_json({"success": False, "error": "Ação GET inválida."}, 404)
        except PermissionError as exc:
            self._send_json({"success": False, "error": str(exc)}, 401)
        except (ValueError, TypeError) as exc:
            self._send_json({"success": False, "error": str(exc)}, 400)
        except Exception as exc:
            self._send_json({"success": False, "error": str(exc)}, 500)

    def do_POST(self):
        try:
            parsed_post = urlparse(self.path)
            query = parse_qs(parsed_post.query)
            query_action = str(query.get("action", [""])[0] or "")
            if query_action == "processar_edital_pdf_binario":
                self._protect_same_origin()
                length = int(self.headers.get("Content-Length", "0") or 0)
                if length <= 0:
                    raise ValueError("Selecione um arquivo PDF.")
                if length > MAX_EDITAL_PDF_UPLOAD_BYTES:
                    raise ValueError("Para envio direto, o PDF deve ter no máximo 4 MB. Use o campo de link para arquivos maiores.")
                raw = self.rfile.read(length)
                filename = str(query.get("nome", ["edital.pdf"])[0] or "edital.pdf")
                extracted = extract_edital_pdf_bytes(raw, filename)
                self._send_json({"success": True, **extracted})
                return

            data = self._read_json()
            action = data.get("action", "")

            if action == "processar_edital_pdf":
                self._protect_same_origin()
                extracted = extract_edital_pdf(data.get("pdf_base64", ""), data.get("nome", "edital.pdf"))
                self._send_json({"success": True, **extracted})
                return

            if action == "processar_edital_link":
                self._protect_same_origin()
                extracted = extract_edital_from_url(data.get("url", ""))
                self._send_json({"success": True, **extracted})
                return



            if action == "estudo_ia":
                self._protect_ai_endpoint()
                allowed_subjects = {'PORTUGUES': 'Língua Portuguesa', 'ETICA': 'Ética no Serviço Público', 'DIREITO_CONSTITUCIONAL': 'Noções de Direito Constitucional', 'DIREITO_ADMINISTRATIVO': 'Noções de Direito Administrativo', 'INFORMATICA': 'Noções de Informática', 'RACIOCINIO_LOGICO': 'Raciocínio Lógico', 'PREVIDENCIARIO': 'Seguridade Social e Legislação Previdenciária'}
                allowed_modes = {
                    "AULA": "produzir um material completo de estudo com aula, revisão, memorização e questões comentadas",
                    "REVISAO": "produzir um material completo de estudo com aula, revisão, memorização e questões comentadas",
                    "PLANO": "produzir um material completo de estudo com aula, revisão, memorização e questões comentadas",
                    "FLASHCARDS": "produzir um material completo de estudo com aula, revisão, memorização e questões comentadas",
                    "DESAFIO": "produzir um material completo de estudo com aula, revisão, memorização e questões comentadas",
                }
                subject_id = str(data.get("materiaId", "")).strip().upper()
                subject_name = allowed_subjects.get(subject_id)
                if not subject_name:
                    raise ValueError("Matéria inválida para o cargo de Técnico.")
                requested_mode = str(data.get("modo", "AULA")).strip().upper()
                mode_key = "AULA"
                mode_description = allowed_modes.get(requested_mode, allowed_modes["AULA"])
                topic = re.sub(r"\s+", " ", str(data.get("topico", "")).strip())[:260]
                objective = re.sub(r"\s+", " ", str(data.get("objetivo", "")).strip())[:500]
                if not topic:
                    raise ValueError("Escolha um tópico para estudar.")
                try:
                    minutes = max(10, min(120, int(data.get("minutos", 35) or 35)))
                except (TypeError, ValueError):
                    minutes = 35
                performance = data.get("desempenho", {}) if isinstance(data.get("desempenho"), dict) else {}
                error_themes = [
                    re.sub(r"\s+", " ", str(item).strip())[:140]
                    for item in (data.get("temasComErro") or [])[:12]
                    if str(item).strip()
                ]
                safe_performance = {
                    "respondidas": max(0, int(performance.get("respondidas", 0) or 0)),
                    "acertos": max(0, int(performance.get("acertos", 0) or 0)),
                    "percentual": max(0, min(100, int(performance.get("percentual", 0) or 0))),
                    "sequencia": max(0, int(performance.get("sequencia", 0) or 0)),
                    "categoriaPercentual": max(0, min(100, int(performance.get("categoriaPercentual", 0) or 0))),
                }

                mode_rules = {
                    "AULA": "Entregue um único material completo: 4 a 8 seções progressivas e densas, conceitos e aplicações, fontes seguras, distinções cobradas, pegadinhas, revisão ativa, 8 a 12 flashcards, 3 a 5 questões comentadas, checklist e próximo passo.",
                }

                source_guide = STUDY_SOURCE_GUIDES.get(subject_id, [])
                related_edital_items = find_related_edital_items(topic, subject_id=subject_id, limit=10)
                edital_pdf = data.get("editalPdf", {}) if isinstance(data.get("editalPdf"), dict) else {}
                edital_pdf_name = re.sub(r"[^\wÀ-ÿ .()\-]", "", str(edital_pdf.get("name") or edital_pdf.get("nome") or "").strip())[:180]
                edital_pdf_text = str(edital_pdf.get("text") or edital_pdf.get("texto") or "").strip()[:MAX_EDITAL_PDF_TEXT_CHARS]
                edital_pdf_excerpt = select_relevant_edital_pdf_excerpt(
                    edital_pdf_text, topic, subject_name, related_edital_items, max_chars=9_000
                ) if edital_pdf_text else ""

                # O prefixo fixo vem primeiro para favorecer o cache de prompt dos provedores.
                # Os dados variáveis da sessão ficam no final, sem perder nenhuma regra.
                prompt = f"""
Você é a Central de Estudos do INSS para Técnico do Seguro Social, nível médio. Use o programa de 2022 como referência e diferencie fatos de hipóteses sobre futuro concurso.
MATÉRIA: {subject_name}. TÓPICO: {topic}.
OBJETIVO: {objective}.
FONTES: {json.dumps(source_guide,ensure_ascii=False)}
ITENS RELACIONADOS: {json.dumps(related_edital_items,ensure_ascii=False)}
MATERIAL: {edital_pdf_excerpt}
Ensine a regra, suas exceções, casos e revisão. Não invente lei, artigo, prazo ou requisitos. Confira alterações de 2026 na fonte indicada.
Adapte o treino ao Cebraspe, FCC e FGV. Este endpoint gera questões A–E complementares; os três formatos completos já estão no banco fixo. Não apresente geração como questão oficial.
""".strip()
                grounding_catalog = build_study_grounding_catalog(
                    subject_id, topic, source_guide, related_edital_items,
                    pdf_excerpt=edital_pdf_excerpt, pdf_name=edital_pdf_name
                )
                study, used_key_index, actual_model, provider, fallback_active, provider_warning = call_ai_study_studio(
                    prompt, mode_key, grounding=grounding_catalog
                )
                self._send_json({
                    "success": True,
                    "titulo": str(study.get("titulo", "")).strip(),
                    "introducao": str(study.get("introducao", "")).strip(),
                    "objetivos": study.get("objetivos", []) if isinstance(study.get("objetivos"), list) else [],
                    "secoes": study.get("secoes", []) if isinstance(study.get("secoes"), list) else [],
                    "referencias_essenciais": study.get("referencias_essenciais", []) if isinstance(study.get("referencias_essenciais"), list) else [],
                    "quadros_comparativos": study.get("quadros_comparativos", []) if isinstance(study.get("quadros_comparativos"), list) else [],
                    "pegadinhas_inss": study.get("pegadinhas_inss", []) if isinstance(study.get("pegadinhas_inss"), list) else [],
                    "revisao_ativa": study.get("revisao_ativa", []) if isinstance(study.get("revisao_ativa"), list) else [],
                    "flashcards": study.get("flashcards", []) if isinstance(study.get("flashcards"), list) else [],
                    "questoes": study.get("questoes", []) if isinstance(study.get("questoes"), list) else [],
                    "checklist": study.get("checklist", []) if isinstance(study.get("checklist"), list) else [],
                    "proxima_sessao": str(study.get("proxima_sessao", "")).strip(),
                    "modelo": actual_model,
                    "provedor": provider,
                    "provedor_principal": "openai",
                    "fallback_ativo": fallback_active,
                    "aviso_provedor": provider_warning,
                    "escopo": "Técnico do Seguro Social - cargo de Técnico - nivel medio",
                    "edital_pdf_usado": bool(edital_pdf_excerpt),
                    "edital_pdf_nome": edital_pdf_name if edital_pdf_excerpt else "",
                    "controle_factual": {
                        "ativo": True,
                        "modo": "base_fechada",
                        "versao": "grounded-v2",
                    },
                })
                return

            if action == "assistente":
                self._protect_ai_endpoint()
                mode = normalize_key(data.get("modo", "duvida"))
                message = re.sub(r"\s+", " ", str(data.get("mensagem", "")).strip())[:4000]
                context = data.get("contexto", {})
                raw_history = data.get("historico", [])
                if not message:
                    raise ValueError("Digite uma pergunta para o assistente.")
                if not isinstance(context, dict):
                    context = {}
                if not isinstance(raw_history, list):
                    raw_history = []

                safe_history = []
                history_chars = 0
                for raw_turn in raw_history[-12:]:
                    if not isinstance(raw_turn, dict):
                        continue
                    role = str(raw_turn.get("role", "")).strip().lower()
                    if role not in ("user", "assistant"):
                        continue
                    text = re.sub(r"\s+", " ", str(raw_turn.get("text", "")).strip())[:1800]
                    if not text:
                        continue
                    if history_chars + len(text) > 11000:
                        remaining = 11000 - history_chars
                        if remaining < 120:
                            break
                        text = text[:remaining]
                    safe_history.append({"role": role, "text": text})
                    history_chars += len(text)

                previous_user_turn = next(
                    (turn["text"] for turn in reversed(safe_history) if turn["role"] == "user"),
                    "",
                )
                previous_assistant_turn = next(
                    (turn["text"] for turn in reversed(safe_history) if turn["role"] == "assistant"),
                    "",
                )
                follow_up_markers = (
                    "esse", "essa", "isso", "ele", "ela", "deste", "dessa", "sobre isso",
                    "acha", "saturado", "cair", "entao", "mas", "e quanto", "nesse caso",
                )
                normalized_current = normalize_key(message)
                is_contextual_follow_up = bool(safe_history) and (
                    len(message) <= 220
                    or any(marker in normalized_current for marker in follow_up_markers)
                )
                active_topic_anchor = previous_user_turn if is_contextual_follow_up and previous_user_turn else message

                allowed_modes = {
                    "duvida": "tirar dúvida e explicar conteúdo",
                    "explicar_questao": "explicar a questão atual e cada alternativa",
                    "plano_estudo": "montar plano de estudo personalizado",
                    "revisar_erros": "revisar erros e pontos fracos",
                    "flashcards": "criar flashcards",
                    "treino_rapido": "criar treino rápido A-E",
                }
                mode_description = allowed_modes.get(mode, allowed_modes["duvida"])

                safe_context = {
                    "tela": str(context.get("tela", "")).strip()[:80],
                    "bancoQuestoes": int(context.get("bancoQuestoes", 0) or 0),
                    "desempenho": context.get("desempenho", {}) if isinstance(context.get("desempenho"), dict) else {},
                    "temasComErro": [str(item)[:120] for item in (context.get("temasComErro") or [])[:12]],
                    "questaoAtual": context.get("questaoAtual", {}) if isinstance(context.get("questaoAtual"), dict) else {},
                }
                safe_context["questaoAtual"] = {
                    "enunciado": str(safe_context["questaoAtual"].get("enunciado", ""))[:3500],
                    "alternativas": [str(item)[:800] for item in (safe_context["questaoAtual"].get("alternativas") or [])[:5]],
                    "resposta": str(safe_context["questaoAtual"].get("resposta", ""))[:800],
                    "tema": str(safe_context["questaoAtual"].get("tema", ""))[:200],
                    "explicacao": str(safe_context["questaoAtual"].get("explicacao", ""))[:3500],
                }

                prompt = f"""
Você é o assistente de estudos INSS, para Técnico do Seguro Social. Programa de referência: edital de 2022, com atualização em 09/09/2026. Não é um serviço oficial do INSS.
FUNÇÃO: {mode_description}. PEDIDO: {message}.
HISTÓRICO: {json.dumps(safe_history,ensure_ascii=False)}
CONTEXTO: {json.dumps(safe_context,ensure_ascii=False)}
ASSUNTO: {active_topic_anchor}
Ensine Português, Ética, Constitucional, Administrativo, Informática, Lógica e Previdenciário.
Use casos de segurados, dependentes, contribuições, benefícios, BPC e processo previdenciário. Diferencie RGPS e RPPS.
Bancas são hipóteses: Cebraspe (Certo/Errado), FCC e FGV (A–E). Não invente confirmação de banca, data, vagas ou nota de corte.
Use somente fundamentos identificáveis. Sem consulta à fonte atual, declare a limitação para mudanças normativas recentes. Salário-maternidade não exige carência, mas exige qualidade de segurado; conferir orientação oficial do INSS.
Não produza textos para avaliação escrita. Resolva o pedido em português claro; mantenha continuidade com o histórico.
Não exponha respostas de simulados em andamento. O contexto pode omitir deliberadamente a questão atual.
Quando gerar treino, forneça o mesmo núcleo em três versões: CEBRASPE/CERTO_ERRADO com alternativas ["CERTO","ERRADO"] e gabarito textual; FCC e FGV/MULTIPLA_ESCOLHA com cinco alternativas e gabarito A-E. Não altere o fundamento entre versões.
Responda no esquema JSON. Preencha flashcards e questoes_treino apenas quando solicitados; caso contrário use arrays vazios. Questões adicionais da IA devem ser identificadas como autorais e provisórias. O banco incluído no sistema não deve ser substituído pelas gerações da IA.
""".strip()
                answer, used_key_index, actual_model, provider, fallback_active, provider_warning = call_ai_assistant(prompt)
                self._send_json({
                    "success": True,
                    "resposta": str(answer.get("resposta", "")).strip(),
                    "resumo": str(answer.get("resumo", "")).strip(),
                    "proximos_passos": answer.get("proximos_passos", []) if isinstance(answer.get("proximos_passos"), list) else [],
                    "flashcards": answer.get("flashcards", []) if isinstance(answer.get("flashcards"), list) else [],
                    "questoes_treino": answer.get("questoes_treino", []) if isinstance(answer.get("questoes_treino"), list) else [],
                    "modelo": actual_model,
                    "provedor": provider,
                    "provedor_principal": "openai",
                    "fallback_ativo": fallback_active,
                    "aviso_provedor": provider_warning,
                    "escopo": "Técnico do Seguro Social - cargo de Técnico - nivel medio",
                })
                return

            if action == "register":
                self._protect_same_origin()
                _consume_auth_rate_limit(self._client_fingerprint())
                login = str(data.get("login", "")).strip().lower()
                password = str(data.get("senha", ""))
                if not re.fullmatch(r"[a-z0-9][a-z0-9._-]{2,31}", login):
                    raise ValueError("Use de 3 a 32 caracteres: letras sem acento, números, ponto, hífen ou sublinhado.")
                if not 8 <= len(password) <= 128:
                    raise ValueError("A senha deve ter entre 8 e 128 caracteres.")
                if not re.search(r"[A-Za-zÀ-ÖØ-öø-ÿ]", password) or not re.search(r"\d", password):
                    raise ValueError("A senha deve conter ao menos uma letra e um número.")

                protected_password = hash_password(password)
                with db_cursor() as (_conn, cursor):
                    cursor.execute("""
                        INSERT INTO usuarios (login, senha)
                        VALUES (%s, %s)
                        ON CONFLICT (login) DO NOTHING
                        RETURNING id, login
                    """, (login, protected_password))
                    row = cursor.fetchone()
                if not row:
                    self._send_json({"success": False, "error": "Este usuário já está cadastrado."}, 409)
                    return

                is_admin = str(row[1]).lower() in ADMIN_USERS
                token = create_token(row[0], row[1], is_admin)
                self._send_json({
                    "success": True,
                    "token": token,
                    "user": {"id": row[0], "username": str(row[1]), "is_admin": is_admin},
                }, 201)
                return

            if action == "login":
                self._protect_same_origin()
                _consume_auth_rate_limit(self._client_fingerprint())
                login = str(data.get("login", "")).strip().lower()
                password = str(data.get("senha", ""))
                if not login or not password:
                    raise ValueError("Informe usuário e senha.")

                row = None
                with db_cursor() as (_conn, cursor):
                    cursor.execute(
                        "SELECT id, login, senha FROM usuarios WHERE LOWER(login) = %s LIMIT 1",
                        (login,),
                    )
                    account = cursor.fetchone()
                    if account and verify_password(password, account[2]):
                        row = account[:2]
                        if not str(account[2]).startswith("pbkdf2_sha256$"):
                            cursor.execute(
                                "UPDATE usuarios SET senha = %s WHERE id = %s",
                                (hash_password(password), account[0]),
                            )

                if not row:
                    self._send_json({"success": False, "error": "Usuário ou senha incorretos."}, 401)
                    return
                is_admin = str(row[1]).lower() in ADMIN_USERS
                token = create_token(row[0], row[1], is_admin)
                self._send_json({
                    "success": True,
                    "token": token,
                    "user": {"id": row[0], "username": str(row[1]), "is_admin": is_admin},
                })
                return

            user = self._user()
            user_id = int(user["uid"])

            if action == "salvar_progresso":
                self._protect_same_origin()
                ensure_user_progress_schema()
                progress = normalize_user_progress(data.get("progress"))
                with db_cursor() as (_conn, cursor):
                    cursor.execute("""
                        INSERT INTO inss_progresso_usuarios (usuario_id, dados, revisao, atualizado_em)
                        VALUES (%s, %s::jsonb, 1, NOW())
                        ON CONFLICT (usuario_id) DO UPDATE
                        SET dados = EXCLUDED.dados,
                            revisao = inss_progresso_usuarios.revisao + 1,
                            atualizado_em = NOW()
                        RETURNING dados, revisao, atualizado_em
                    """, (user_id, json.dumps(progress, ensure_ascii=False, separators=(",", ":"))))
                    row = cursor.fetchone()

                saved_progress = json_value(row[0], progress)
                self._send_json({
                    "success": True,
                    "progress": saved_progress if isinstance(saved_progress, dict) else progress,
                    "revision": int(row[1] or 1),
                    "updated_at": row[2].isoformat() if row[2] else None,
                })
                return

            if action == "responder":
                question_id = int(data.get("questao_id"))
                answer = normalize_answer(data.get("resposta"))
                with db_cursor() as (conn, cursor):
                    cursor.execute("""
                        SELECT q.resposta_correta
                        FROM inss_questoes q
                        JOIN inss_assuntos a ON a.id = q.assunto_id
                        JOIN inss_categorias c ON c.id = a.categoria_id
                        WHERE q.id = %s AND LOWER(c.nome) NOT IN (%s, %s)
                    """, (question_id, *EXCLUDED_CATEGORIES))
                    row = cursor.fetchone()
                    if not row:
                        raise ValueError("Questão não encontrada.")
                    correct_answer = normalize_answer(row[0])
                    is_correct = answer == correct_answer
                    cursor.execute("DELETE FROM inss_respostas WHERE questao_id = %s AND usuario_id = %s", (question_id, user_id))
                    cursor.execute("INSERT INTO inss_respostas (questao_id, resposta_dada, correta, usuario_id) VALUES (%s, %s, %s, %s)", (question_id, answer, is_correct, user_id))
                self._send_json({"success": True, "correta": is_correct, "resposta_correta": correct_answer})
                return

            if action == "reset":
                topic_id = int(data.get("assunto_id"))
                with db_cursor() as (conn, cursor):
                    cursor.execute("""
                        DELETE FROM inss_respostas
                        WHERE usuario_id = %s
                          AND questao_id IN (
                              SELECT q.id
                              FROM inss_questoes q
                              JOIN inss_assuntos a ON a.id = q.assunto_id
                              JOIN inss_categorias c ON c.id = a.categoria_id
                              WHERE a.id = %s AND LOWER(c.nome) NOT IN (%s, %s)
                          )
                    """, (user_id, topic_id, *EXCLUDED_CATEGORIES))
                self._send_json({"success": True})
                return

            if action == "gerar":
                self._admin()
                topic_id = int(data.get("assunto_id"))
                quantity = max(1, min(20, int(data.get("quantidade", 5))))
                difficulty_code = normalize_inss_difficulty(data.get("dificuldade", "media"))
                material = str(data.get("material", "")).strip()[:24000]
                schema_ready = ensure_question_profile_schema()

                with db_cursor() as (_conn, cursor):
                    cursor.execute("""
                        SELECT a.nome, c.nome FROM inss_assuntos a
                        JOIN inss_categorias c ON c.id = a.categoria_id
                        WHERE a.id = %s
                    """, (topic_id,))
                    topic = cursor.fetchone()
                    if not topic:
                        raise ValueError("Assunto não encontrado.")
                    profile = edital_profile(topic[1], topic[0])
                    if not profile:
                        raise ValueError(
                            "Assunto bloqueado: não pertence ao conteúdo expresso do edital de referência de 2022 "
                            "para Técnico do Seguro Social, cargo de Técnico."
                        )
                    cursor.execute(
                        "SELECT enunciado FROM inss_questoes WHERE assunto_id = %s ORDER BY id DESC LIMIT 240",
                        (topic_id,),
                    )
                    existing = [row[0] for row in cursor.fetchall()]

                answer_plan = build_balanced_answer_plan(quantity)
                mode_plan = build_item_mode_plan(profile["categoria"], quantity)
                pending_slots = [
                    {"answer": answer_plan[index], "mode": mode_plan[index]}
                    for index in range(quantity)
                ]
                accepted = []
                comparison = list(existing)
                rejection_counts = {}
                providers = []
                models = []
                provider_warnings = []
                fallback_active = False
                batch_calls = 0
                base_batches = (quantity + 4) // 5
                max_batch_calls = base_batches + 3
                generation_deadline = time.monotonic() + 185

                def reject(reason):
                    reason = str(reason or "falha_editorial_desconhecida")
                    rejection_counts[reason] = rejection_counts.get(reason, 0) + 1

                while (
                    pending_slots
                    and batch_calls < max_batch_calls
                    and time.monotonic() < generation_deadline
                ):
                    batch_calls += 1
                    current_slots = pending_slots[:5]
                    pending_slots = pending_slots[5:]
                    existing_excerpt = "\n".join(
                        f"- {normalize_statement(statement)[:180]}"
                        for statement in comparison[-60:]
                    )
                    rejection_feedback = "\n".join(
                        f"- {reason}: {count} ocorrência(s)"
                        for reason, count in sorted(
                            rejection_counts.items(),
                            key=lambda item: (-item[1], item[0]),
                        )[:8]
                    )
                    prompt = build_generation_prompt(
                        category=profile["categoria"],
                        topic=profile["assunto"],
                        item_edital=profile["item_edital"],
                        difficulty=difficulty_code,
                        answer_plan=[slot["answer"] for slot in current_slots],
                        mode_plan=[slot["mode"] for slot in current_slots],
                        total_requested=quantity,
                        batch_number=batch_calls,
                        total_batches=max_batch_calls,
                        existing_excerpt=existing_excerpt,
                        material=material,
                        rejection_feedback=rejection_feedback,
                    )
                    try:
                        (
                            generated,
                            _used_key_index,
                            actual_model,
                            provider,
                            batch_fallback_active,
                            provider_warning,
                        ) = call_ai_questions(prompt, len(current_slots))
                    except Exception as exc:
                        pending_slots = current_slots + pending_slots
                        if not accepted:
                            raise
                        provider_warnings.append(
                            "A geração foi encerrada após um lote parcial por falha do provedor: "
                            f"{_redact_provider_error(exc)}"
                        )
                        break

                    providers.append(provider)
                    models.append(actual_model)
                    fallback_active = fallback_active or bool(batch_fallback_active)
                    if provider_warning:
                        provider_warnings.append(provider_warning)

                    rejected_slots = []
                    for item, slot in zip(generated, current_slots):
                        if not isinstance(item, dict):
                            reject("item_nao_e_objeto")
                            rejected_slots.append(slot)
                            continue

                        statement = normalize_statement(item.get("enunciado", ""))
                        raw_answer = str(item.get("resposta_correta") or "").strip().upper()
                        explanations = item.get("explicacoes_opcoes", {})
                        if raw_answer not in LETTERS:
                            reject("gabarito_invalido")
                            rejected_slots.append(slot)
                            continue
                        formatted_options = normalize_options(item.get("alternativas", []))

                        metadata_ok, metadata_reason = assess_generation_metadata(
                            item,
                            expected_answer=slot["answer"],
                            expected_mode=slot["mode"],
                            expected_difficulty=difficulty_code,
                            topic=profile["assunto"],
                        )
                        if not metadata_ok:
                            reject(metadata_reason)
                            rejected_slots.append(slot)
                            continue
                        if is_near_duplicate(statement, comparison):
                            reject("questao_repetida_ou_quase_repetida")
                            rejected_slots.append(slot)
                            continue

                        compatible, reason, _ = question_level_assessment(
                            statement,
                            formatted_options,
                            explanations,
                            topic[1],
                            topic[0],
                            "aprovada_nivel_medio",
                            answer=raw_answer,
                            quality_level="generated",
                        )
                        if not compatible:
                            reject(reason)
                            rejected_slots.append(slot)
                            continue

                        audit = item.get("auditoria", {})
                        stored_explanations = {
                            letter: str(explanations[letter]).strip()
                            for letter in LETTERS
                        }
                        stored_explanations.update({
                            "_fundamento_edital": str(item.get("fundamento_edital") or "").strip(),
                            "_modelo_item": slot["mode"],
                            "_dificuldade": difficulty_code,
                            "_auditoria_unicidade": str(audit.get("unicidade") or "").strip(),
                            "_auditoria_distratores": str(audit.get("distratores") or "").strip(),
                            "_auditoria_nivel_medio": str(audit.get("nivel_medio") or "").strip(),
                            "_perfil_versao": INSS_PROFILE_VERSION,
                        })
                        accepted.append({
                            "enunciado": statement,
                            "alternativas": formatted_options,
                            "resposta_correta": raw_answer,
                            "explicacoes": stored_explanations,
                            "motivo": reason,
                        })
                        comparison.append(statement)

                    pending_slots.extend(rejected_slots)

                if not accepted:
                    rejection_summary = ", ".join(
                        f"{reason} ({count})"
                        for reason, count in sorted(
                            rejection_counts.items(),
                            key=lambda item: (-item[1], item[0]),
                        )[:5]
                    )
                    raise RuntimeError(
                        "Nenhuma questão passou pelo controle de edital, nível médio e perfil FCC/FGV. "
                        f"Falhas principais: {rejection_summary or 'não detalhadas'}."
                    )
                with db_cursor() as (_conn, cursor):
                    for question in accepted:
                        if schema_ready:
                            cursor.execute("""
                                INSERT INTO inss_questoes (
                                    assunto_id, enunciado, alternativas, resposta_correta, explicacoes,
                                    cargo_codigo, escolaridade, perfil_cobranca, status_adequacao,
                                    item_edital, motivo_adequacao, revisado_em
                                )
                                VALUES (%s, %s, %s, %s, %s, NULL, 'nivel_medio', %s,
                                        'aprovada_nivel_medio', %s, %s, NOW())
                            """, (
                                topic_id,
                                question["enunciado"],
                                json.dumps(question["alternativas"], ensure_ascii=False),
                                question["resposta_correta"],
                                json.dumps(question["explicacoes"], ensure_ascii=False),
                                INSS_PROFILE_VERSION,
                                profile["item_edital"],
                                question["motivo"],
                            ))
                        else:
                            cursor.execute("""
                                INSERT INTO inss_questoes (assunto_id, enunciado, alternativas, resposta_correta, explicacoes)
                                VALUES (%s, %s, %s, %s, %s)
                            """, (
                                topic_id,
                                question["enunciado"],
                                json.dumps(question["alternativas"], ensure_ascii=False),
                                question["resposta_correta"],
                                json.dumps(question["explicacoes"], ensure_ascii=False),
                            ))
                if pending_slots:
                    provider_warnings.append(
                        f"{len(pending_slots)} questão(ões) não foram gravadas porque não passaram "
                        "pelo controle editorial dentro do orçamento desta solicitação."
                    )
                unique_warnings = list(dict.fromkeys(
                    warning for warning in provider_warnings if warning
                ))
                self._send_json({
                    "success": True,
                    "solicitadas": quantity,
                    "inseridas": len(accepted),
                    "nao_inseridas": max(0, quantity - len(accepted)),
                    "motivos_rejeicao": rejection_counts,
                    "assunto": profile["assunto"],
                    "categoria": profile["categoria"],
                    "cargo_codigo": None,
                    "escolaridade": "nivel_medio",
                    "perfil_cobranca": INSS_PROFILE_VERSION,
                    "perfil_editorial": {
                        "base": INSS_EMPIRICAL_PROFILE["calibration"],
                        "formato": "multipla_escolha_A_E",
                    },
                    "lotes_ia": batch_calls,
                    "modelo": ", ".join(dict.fromkeys(models)),
                    "provedor": "+".join(dict.fromkeys(providers)),
                    "provedor_principal": "openai",
                    "fallback_ativo": fallback_active,
                    "aviso_provedor": " ".join(unique_warnings),
                })
                return

            if action == "atualizar_questao":
                self._admin()
                question_id = int(data.get("questao_id"))
                statement = normalize_statement(data.get("enunciado", ""))
                options = data.get("alternativas", [])
                raw_answer = str(data.get("resposta_correta") or "").strip().upper()
                answer_match = re.match(r"^([A-E])(?:\s*$|\s*[).:\-])", raw_answer)
                answer = answer_match.group(1) if answer_match else ""
                explanations = data.get("explicacoes", {})
                if len(statement) < 30 or not isinstance(options, list) or len(options) != 5:
                    raise ValueError("Informe enunciado e exatamente cinco alternativas.")
                if answer not in LETTERS:
                    raise ValueError("Informe um gabarito válido entre A e E.")
                if not isinstance(explanations, dict):
                    raise ValueError("Explicações devem ser um objeto JSON.")
                formatted_options = normalize_options(options)
                schema_ready = ensure_question_profile_schema()
                with db_cursor() as (conn, cursor):
                    cursor.execute("""
                        SELECT a.nome, c.nome
                        FROM inss_questoes q
                        JOIN inss_assuntos a ON a.id = q.assunto_id
                        JOIN inss_categorias c ON c.id = a.categoria_id
                        WHERE q.id = %s AND LOWER(c.nome) NOT IN (%s, %s)
                    """, (question_id, *EXCLUDED_CATEGORIES))
                    topic = cursor.fetchone()
                    if not topic:
                        raise ValueError("Questão não encontrada.")
                    compatible, reason, profile = question_level_assessment(
                        statement,
                        formatted_options,
                        explanations,
                        topic[1],
                        topic[0],
                        "pendente",
                        answer=answer,
                        quality_level="published",
                    )
                    if not compatible:
                        raise ValueError(
                            "A edição foi bloqueada pelo controle de nível médio/FCC/FGV: "
                            f"{reason}."
                        )
                    if schema_ready:
                        cursor.execute("""
                            UPDATE inss_questoes
                            SET enunciado = %s, alternativas = %s, resposta_correta = %s,
                                explicacoes = %s, cargo_codigo = NULL, escolaridade = 'nivel_medio',
                                perfil_cobranca = %s, status_adequacao = 'aprovada_nivel_medio',
                                item_edital = %s, motivo_adequacao = %s, revisado_em = NOW()
                            WHERE id = %s
                        """, (
                            statement,
                            json.dumps(formatted_options, ensure_ascii=False),
                            answer,
                            json.dumps(explanations, ensure_ascii=False),
                            INSS_PROFILE_VERSION,
                            profile["item_edital"] if profile else None,
                            reason,
                            question_id,
                        ))
                    else:
                        cursor.execute("""
                            UPDATE inss_questoes
                            SET enunciado = %s, alternativas = %s, resposta_correta = %s, explicacoes = %s
                            WHERE id = %s
                        """, (
                            statement,
                            json.dumps(formatted_options, ensure_ascii=False),
                            answer,
                            json.dumps(explanations, ensure_ascii=False),
                            question_id,
                        ))
                self._send_json({"success": True})
                return

            if action == "deletar_questao":
                self._admin()
                question_id = int(data.get("questao_id"))
                with db_cursor() as (conn, cursor):
                    cursor.execute("""
                        SELECT q.id
                        FROM inss_questoes q
                        JOIN inss_assuntos a ON a.id = q.assunto_id
                        JOIN inss_categorias c ON c.id = a.categoria_id
                        WHERE q.id = %s AND LOWER(c.nome) NOT IN (%s, %s)
                    """, (question_id, *EXCLUDED_CATEGORIES))
                    if not cursor.fetchone():
                        raise ValueError("Questão não encontrada no escopo de Técnico do Seguro Social — cargo de Técnico.")
                    cursor.execute("DELETE FROM inss_respostas WHERE questao_id = %s", (question_id,))
                    cursor.execute("DELETE FROM inss_questoes WHERE id = %s", (question_id,))
                self._send_json({"success": True})
                return

            self._send_json({"success": False, "error": "Ação POST inválida."}, 404)
        except ProviderRateLimitError as exc:
            self._send_json(
                {
                    "success": False,
                    "error": str(exc),
                    "retry_after": exc.retry_after,
                    "rate_limit_scope": exc.scope,
                },
                429,
                {"Retry-After": str(exc.retry_after)},
            )
        except RateLimitError as exc:
            self._send_json(
                {"success": False, "error": str(exc), "retry_after": exc.retry_after},
                429,
                {"Retry-After": str(exc.retry_after)},
            )
        except ProviderTimeoutError as exc:
            self._send_json({"success": False, "error": str(exc)}, 504)
        except PermissionError as exc:
            self._send_json({"success": False, "error": str(exc)}, 401)
        except (ValueError, TypeError, json.JSONDecodeError) as exc:
            self._send_json({"success": False, "error": str(exc)}, 400)
        except Exception as exc:
            self._send_json({"success": False, "error": str(exc)}, 500)
