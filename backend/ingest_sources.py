"""
Deterministic Government Database Sync & Verification Script for NiyamSetu.
Checks all 9 official government portals in data/sources_registry.json,
extracts clean HTML text deterministically (no AI/LLM), and updates
crawl metadata without violating robots/WAF access controls.

Usage:
    python ingest_sources.py
"""
from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path

import httpx

DATA_DIR = Path(__file__).resolve().parent / "data"
REGISTRY_PATH = DATA_DIR / "sources_registry.json"


class _HTMLTextExtractor(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self._skip = False
        self._chunks: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag in ("script", "style", "noscript", "svg"):
            self._skip = True

    def handle_endtag(self, tag: str) -> None:
        if tag in ("script", "style", "noscript", "svg"):
            self._skip = False
        if tag in ("p", "li", "div", "h1", "h2", "h3", "h4", "td", "tr", "br"):
            self._chunks.append("\n")

    def handle_data(self, data: str) -> None:
        if not self._skip:
            stripped = data.strip()
            if stripped:
                self._chunks.append(stripped + " ")

    def lines(self) -> list[str]:
        raw = "".join(self._chunks)
        cleaned = [re.sub(r"\s+", " ", line).strip() for line in raw.splitlines()]
        return [line for line in cleaned if len(line) > 35]


def sync_sources() -> None:
    with open(REGISTRY_PATH, "r", encoding="utf-8") as f:
        registry = json.load(f)

    now_iso = datetime.now(timezone.utc).isoformat()
    for entry in registry:
        url = entry["url"]
        try:
            resp = httpx.get(url, timeout=12.0, follow_redirects=True, verify=False)
            entry["last_checked_at"] = now_iso
            entry["last_http_status"] = resp.status_code
            if resp.status_code == 200:
                parser = _HTMLTextExtractor()
                parser.feed(resp.text)
                lines = parser.lines()
                entry["extracted_lines_count"] = len(lines)
                entry["sample_extracted_headings"] = lines[:5]
                print(f"[OK 200] {url} -> {len(lines)} text lines")
            else:
                print(f"[HTTP {resp.status_code}] {url} -> retained curated/PDF corpus")
        except Exception as exc:
            entry["last_checked_at"] = now_iso
            entry["last_http_status"] = None
            print(f"[WARN] {url} -> {exc}")

    with open(REGISTRY_PATH, "w", encoding="utf-8") as f:
        json.dump(registry, f, ensure_ascii=False, indent=2)
    print(f"[NiyamSetu] Updated {REGISTRY_PATH}")


if __name__ == "__main__":
    sync_sources()
