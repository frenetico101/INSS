"""Aplica a política reversível de frequência Cebraspe aos núcleos autorais.
A fonte autoral não é apagada: apenas o runtime gerado é filtrado.
"""
from __future__ import annotations
import json
from pathlib import Path
from typing import Iterable

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CONFIG = ROOT / "config" / "cebraspe_frequency_filter.json"

def load_policy(path: Path = DEFAULT_CONFIG) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))

def apply_frequency_filter(items: Iterable[dict], policy: dict | None = None):
    policy = policy or load_policy()
    blocked = {row["topic"] for row in policy.get("disabledTopics", [])}
    source = list(items)
    kept = [item for item in source if item.get("topic") not in blocked]
    removed = [item for item in source if item.get("topic") in blocked]
    log = {
        "policyVersion": policy.get("policyVersion"),
        "inputBases": len(source),
        "outputBases": len(kept),
        "removedBases": len(removed),
        "removedTopics": [item.get("topic") for item in removed],
        "runtimeVersionsBefore": len(source) * 3,
        "runtimeVersionsAfter": len(kept) * 3,
        "runtimeVersionsRemoved": len(removed) * 3,
        "reversible": True,
    }
    return kept, log

if __name__ == "__main__":
    import sys
    sys.path.insert(0, str(ROOT / "scripts" / "authoring"))
    import knowledge, specific_extra, general_law, language_it, logic, coverage_extra  # noqa: F401
    kept, log = apply_frequency_filter(knowledge.ITEMS)
    print(json.dumps(log, ensure_ascii=False, indent=2))
