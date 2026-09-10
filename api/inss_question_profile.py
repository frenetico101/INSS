"""Validação editorial de questões A–E complementares para Técnico do INSS.

São heurísticas de formato, sem calibração empírica. O banco fixo e seus três
formatos ficam em src/data; o assistente também possui contrato próprio C/E.
"""
import json

import difflib
import hashlib
import random
import re
import secrets
import statistics
import unicodedata


LETTERS = ("A", "B", "C", "D", "E")
PROFILE_VERSION = "inss_nivel_medio_mcq_2026_v2"

# Identificação do perfil editorial; não expressa probabilidade de banca.
EMPIRICAL_PROFILE = {'scope':'INSS Técnico','boards':['CEBRASPE','FCC','FGV'],'calibration':'editorial; sem probabilidade estimada'}

ALL_ITEM_MODES = (
    "CONCEITO_DIRETO",
    "DISTINCAO_PROXIMA",
    "APLICACAO_CURTA",
    "INTERPRETACAO_TRECHO",
    "REESCRITA",
    "ANALISE_MORFOSSINTATICA",
    "COESAO_E_SENTIDO",
)

DIFFICULTY_CODES = (
    "BASICA_NIVEL_MEDIO",
    "INTERMEDIARIA_NIVEL_MEDIO",
    "ALTA_NIVEL_MEDIO",
)

_SPECIFIC_MODE_CYCLE = (
    "CONCEITO_DIRETO",
    "DISTINCAO_PROXIMA",
    "APLICACAO_CURTA",
    "CONCEITO_DIRETO",
    "DISTINCAO_PROXIMA",
)

_PORTUGUESE_MODE_CYCLE = (
    "INTERPRETACAO_TRECHO",
    "REESCRITA",
    "ANALISE_MORFOSSINTATICA",
    "COESAO_E_SENTIDO",
    "DISTINCAO_PROXIMA",
)

_GENERAL_MODE_CYCLE = (
    "CONCEITO_DIRETO",
    "APLICACAO_CURTA",
    "DISTINCAO_PROXIMA",
    "CONCEITO_DIRETO",
    "DISTINCAO_PROXIMA",
)

_COMMAND_PATTERN = re.compile(
    r"\b(?:"
    r"assinale\s+a\s+opcao|"
    r"e\s+correto\s+afirmar|"
    r"esta\s+corret[ao]|"
    r"apresenta\s+(?:corretamente|a\s+correta|o\s+correto)|"
    r"corresponde\s+a|consiste\s+em|denomina\s+se|"
    r"e\s+conhecid[ao]\s+como|pode\s+se\s+afirmar|"
    r"depreende\s+se|infere\s+se|mantem\s+a\s+correcao|"
    r"preserva\s+a\s+correcao|estabelece\s+coesao|"
    r"refere\s+se\s+a|exerce\s+(?:a\s+)?funcao|"
    r"apresenta\s+a\s+(?:denominacao|quantidade|sequencia|conduta)|"
    r"deve\s+(?:adotar|realizar|proceder)|"
    r"qual\s+(?:e|das\s+opcoes)|"
    r"indica\s+corretamente"
    r")\b"
)

_CERTO_ERRADO_PATTERN = re.compile(
    r"\b(?:julgue\s+(?:o|a|os|as)\s+(?:item|itens|afirmacao|afirmacoes)|"
    r"certo\s+ou\s+errado|marque\s+o\s+campo\s+(?:c|e)|"
    r"codigo\s+c\s+caso|codigo\s+e\s+caso)\b"
)

_DANGLING_REFERENCE_PATTERN = re.compile(
    r"\b(?:texto\s+acima|material\s+fornecido|trecho\s+anterior|"
    r"figura\s+acima|tabela\s+acima)\b"
)

_COMBINED_ASSERTIONS_PATTERN = re.compile(
    r"(?:^|\s)(?:I|II|III|IV)\s*[\-–—:]|"
    r"\b(?:apenas|somente)\s+(?:I|II|III|IV)(?:\s+e\s+(?:II|III|IV))?\b"
)

_META_OPTION_PATTERN = re.compile(
    r"\b(?:todas\s+as\s+(?:opcoes|alternativas)\s+anteriores|"
    r"nenhuma\s+das\s+(?:opcoes|alternativas)\s+anteriores|"
    r"todas\s+estao\s+corretas|nenhuma\s+esta\s+correta)\b"
)

_GENERIC_EXPLANATION_PATTERN = re.compile(
    r"^(?:a\s+)?(?:opcao|alternativa)\s+[a-e]\s+(?:e|esta)\s+"
    r"(?:correta|incorreta)\.?$"
)

_TOPIC_STOPWORDS = {
    "acerca", "alteracoes", "aspectos", "conhecimentos", "distrito",
    "emprego", "federal", "fundamentos", "gerais", "instrumentos", "lei",
    "marcos", "nocoes", "organizacao", "politica", "programa", "social",
    "trabalho", "titulo",
}


def normalize_text(value: object) -> str:
    text = unicodedata.normalize("NFKD", str(value or ""))
    text = "".join(char for char in text if not unicodedata.combining(char)).lower()
    text = re.sub(r"[^a-z0-9]+", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def strip_option_label(value: object) -> str:
    return re.sub(r"^\s*[A-E]\s*[).:\-]\s*", "", str(value or ""), flags=re.I).strip()


def build_balanced_answer_plan(quantity: int, seed: str | None = None) -> list[str]:
    """Cria um plano imprevisível cuja frequência entre A-E difere no máximo em 1."""
    quantity = max(0, int(quantity or 0))
    if not quantity:
        return []

    if seed is None:
        rng = secrets.SystemRandom()
    else:
        digest = hashlib.sha256(str(seed).encode("utf-8")).digest()
        rng = random.Random(int.from_bytes(digest[:8], "big"))

    complete_cycles, remainder = divmod(quantity, len(LETTERS))
    plan: list[str] = []
    for _ in range(complete_cycles):
        cycle = list(LETTERS)
        rng.shuffle(cycle)
        plan.extend(cycle)
    if remainder:
        cycle = list(LETTERS)
        rng.shuffle(cycle)
        plan.extend(cycle[:remainder])
    return plan


def build_item_mode_plan(category: str, quantity: int, offset: int = 0) -> list[str]:
    normalized_category = normalize_text(category)
    if "lingua portuguesa" in normalized_category:
        cycle = _PORTUGUESE_MODE_CYCLE
    elif "conhecimentos especificos" in normalized_category:
        cycle = _SPECIFIC_MODE_CYCLE
    else:
        cycle = _GENERAL_MODE_CYCLE
    return [cycle[(offset + index) % len(cycle)] for index in range(max(0, int(quantity or 0)))]


def normalize_difficulty(value: object) -> str:
    normalized = normalize_text(value)
    if normalized in {"facil", "basica", "basico", "basica nivel medio"}:
        return "BASICA_NIVEL_MEDIO"
    if normalized in {"alta", "dificil", "media alta", "alta nivel medio"}:
        return "ALTA_NIVEL_MEDIO"
    return "INTERMEDIARIA_NIVEL_MEDIO"


def build_question_schema(quantity: int) -> dict:
    quantity = max(1, min(5, int(quantity or 1)))
    question_schema = {
        "type": "object",
        "properties": {
            "enunciado": {"type": "string", "minLength": 40, "maxLength": 900},
            "alternativas": {
                "type": "array",
                "minItems": 5,
                "maxItems": 5,
                "items": {"type": "string", "minLength": 2, "maxLength": 450},
            },
            "resposta_correta": {"type": "string", "enum": list(LETTERS)},
            "explicacoes_opcoes": {
                "type": "object",
                "properties": {
                    letter: {"type": "string", "minLength": 28, "maxLength": 700}
                    for letter in LETTERS
                },
                "required": list(LETTERS),
                "additionalProperties": False,
            },
            "modelo_item": {"type": "string", "enum": list(ALL_ITEM_MODES)},
            "dificuldade": {"type": "string", "enum": list(DIFFICULTY_CODES)},
            "fundamento_edital": {"type": "string", "minLength": 30, "maxLength": 500},
            "auditoria": {
                "type": "object",
                "properties": {
                    "unicidade": {"type": "string", "minLength": 35, "maxLength": 500},
                    "distratores": {"type": "string", "minLength": 35, "maxLength": 500},
                    "nivel_medio": {"type": "string", "minLength": 35, "maxLength": 500},
                },
                "required": ["unicidade", "distratores", "nivel_medio"],
                "additionalProperties": False,
            },
        },
        "required": [
            "enunciado",
            "alternativas",
            "resposta_correta",
            "explicacoes_opcoes",
            "modelo_item",
            "dificuldade",
            "fundamento_edital",
            "auditoria",
        ],
        "additionalProperties": False,
    }
    return {
        "type": "object",
        "properties": {
            "questoes": {
                "type": "array",
                "minItems": quantity,
                "maxItems": quantity,
                "items": question_schema,
            }
        },
        "required": ["questoes"],
        "additionalProperties": False,
    }


def build_generation_prompt(**kwargs):
    return "Gere questões autorais A-E para Técnico do Seguro Social do INSS, inspiradas em FCC e FGV. Não invente leis, requisitos ou confirmação de banca. Para o Cebraspe o banco fixo contém a versão Certo/Errado. Use somente o tópico e os fundamentos fornecidos. Explique cada alternativa, preserve uma única resposta correta e cumpra o plano de respostas, modelo_item e dificuldade. Identifique a geração como treino provisório. Dados do lote: " + json.dumps(kwargs, ensure_ascii=False)


def _explanation_map(value: object) -> dict[str, str]:
    if not isinstance(value, dict):
        return {}
    return {str(key).strip().upper(): str(content or "").strip() for key, content in value.items()}


def _option_similarity_reason(options: list[str]) -> str | None:
    normalized = [normalize_text(option) for option in options]
    if any(not option for option in normalized):
        return "alternativa_vazia"
    if len(set(normalized)) != len(normalized):
        return "alternativas_repetidas"
    for first_index, first in enumerate(normalized):
        for second in normalized[first_index + 1 :]:
            if min(len(first), len(second)) < 28:
                continue
            if difflib.SequenceMatcher(None, first, second).ratio() >= 0.965:
                return "alternativas_quase_identicas"
    return None


def assess_inss_mcq(
    statement: object,
    options: object,
    answer: object | None = None,
    explanations: object | None = None,
    quality_level: str = "published",
) -> tuple[bool, str, dict]:
    """Valida formato e sinais editoriais observáveis sem tentar julgar o mérito por palavras mágicas."""
    statement_text = re.sub(r"\s+", " ", str(statement or "")).strip()
    normalized_statement = normalize_text(statement_text)
    raw_options = options if isinstance(options, list) else []
    clean_options = [strip_option_label(option) for option in raw_options[:5]]
    metrics = {
        "statement_chars": len(statement_text),
        "option_chars": [len(option) for option in clean_options],
        "negative_command": bool(re.search(r"\b(?:incorreta|incorreto|exceto)\b", normalized_statement)),
        "scenario": "situacao hipotetica" in normalized_statement,
    }

    if len(raw_options) != 5 or len(clean_options) != 5:
        return False, "formato_nao_possui_cinco_opcoes", metrics
    similarity_reason = _option_similarity_reason(clean_options)
    if similarity_reason:
        return False, similarity_reason, metrics
    if answer is not None and str(answer or "").strip().upper() not in LETTERS:
        return False, "gabarito_invalido", metrics
    if _CERTO_ERRADO_PATTERN.search(normalized_statement):
        return False, "formato_certo_errado_incompativel", metrics
    if any(_META_OPTION_PATTERN.search(normalize_text(option)) for option in clean_options):
        return False, "meta_alternativa_incompativel", metrics
    if len(statement_text) < 30:
        return False, "enunciado_insuficiente", metrics
    if len(statement_text) > 1200:
        return False, "enunciado_excessivamente_extenso", metrics
    if any(len(option) > 650 for option in clean_options):
        return False, "alternativa_excessivamente_extensa", metrics

    if quality_level not in {"published", "generated"}:
        return True, "formato_mcq_compativel", metrics

    if not _COMMAND_PATTERN.search(normalized_statement) and "?" not in statement_text:
        return False, "comando_distante_do_padrao_inss", metrics
    if _DANGLING_REFERENCE_PATTERN.search(normalized_statement):
        return False, "referencia_sem_texto_autossuficiente", metrics
    if _COMBINED_ASSERTIONS_PATTERN.search(statement_text):
        return False, "combinacao_de_assertivas_ausente_na_amostra", metrics

    explanation_map = _explanation_map(explanations)
    if any(not explanation_map.get(letter) for letter in LETTERS):
        return False, "explicacoes_incompletas", metrics
    minimum_explanation = 28 if quality_level == "generated" else 18
    if any(len(explanation_map[letter]) < minimum_explanation for letter in LETTERS):
        return False, "explicacao_superficial", metrics
    normalized_explanations = [normalize_text(explanation_map[letter]) for letter in LETTERS]
    if len(set(normalized_explanations)) < 4:
        return False, "explicacoes_repetitivas", metrics
    if any(_GENERIC_EXPLANATION_PATTERN.fullmatch(text) for text in normalized_explanations):
        return False, "explicacao_generica", metrics

    option_lengths = [len(option) for option in clean_options]
    median_length = statistics.median(option_lengths)
    if median_length >= 24:
        nonzero_min = max(1, min(option_lengths))
        if max(option_lengths) / nonzero_min > 5.0:
            return False, "alternativas_sem_paralelismo_de_extensao", metrics
        if answer is not None:
            correct_length = option_lengths[LETTERS.index(str(answer).strip().upper())]
            if correct_length > median_length * 2.6 or correct_length < median_length * 0.32:
                return False, "gabarito_com_pista_de_extensao", metrics

    if quality_level == "generated":
        if len(statement_text) < 40 or len(statement_text) > 900:
            return False, "extensao_fora_da_faixa_de_geracao", metrics
        absolute_markers = [
            bool(re.search(r"\b(?:sempre|nunca|somente|exclusivamente|qualquer|todos?)\b", normalize_text(option)))
            for option in clean_options
        ]
        if sum(absolute_markers) >= 4:
            return False, "distratores_dependem_de_termos_absolutos", metrics

    return True, f"compativel_{PROFILE_VERSION}", metrics


def assess_generation_metadata(
    item: object,
    *,
    expected_answer: str,
    expected_mode: str,
    expected_difficulty: str,
    topic: str,
) -> tuple[bool, str]:
    if not isinstance(item, dict):
        return False, "item_nao_e_objeto"
    if str(item.get("resposta_correta") or "").strip().upper() != expected_answer:
        return False, "plano_de_gabarito_descumprido"
    if str(item.get("modelo_item") or "").strip().upper() != expected_mode:
        return False, "modelo_de_item_descumprido"
    if str(item.get("dificuldade") or "").strip().upper() != expected_difficulty:
        return False, "dificuldade_descumprida"

    foundation = str(item.get("fundamento_edital") or "").strip()
    if len(foundation) < 30:
        return False, "fundamento_edital_insuficiente"
    audit = item.get("auditoria")
    if not isinstance(audit, dict):
        return False, "auditoria_ausente"
    for key in ("unicidade", "distratores", "nivel_medio"):
        if len(str(audit.get(key) or "").strip()) < 35:
            return False, f"auditoria_{key}_insuficiente"

    topic_tokens = {
        token
        for token in normalize_text(topic).split()
        if len(token) >= 5 and token not in _TOPIC_STOPWORDS
    }
    evidence_text = normalize_text(
        " ".join(
            [
                foundation,
                str(item.get("enunciado") or ""),
                " ".join(str(option or "") for option in item.get("alternativas", []) if option is not None),
            ]
        )
    )
    if topic_tokens and not any(token in evidence_text for token in topic_tokens):
        return False, "sem_ancoragem_lexical_no_objeto_do_edital"
    return True, "metadados_de_qualidade_aprovados"
