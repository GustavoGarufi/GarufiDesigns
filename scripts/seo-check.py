#!/usr/bin/env python3
"""Check the static build for basic SEO and GEO requirements."""

from __future__ import annotations

import json
import re
import sys
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
SITE = "https://www.garufidesigns.com"

EXPECTED = [
    "/",
    "/about/",
    "/contact/",
    "/services/",
    "/services/vr-xr-development/",
    "/services/full-stack-development/",
    "/services/business-automation/",
    "/services/wordpress-development/",
    "/work/scratch/",
    "/work/xr-radar/",
]


class PageParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.title = ""
        self._in_title = False
        self.description = ""
        self.canonical = ""
        self.robots = ""
        self.h1: list[str] = []
        self._in_h1 = False
        self._h1_buf = ""
        self.images_missing_alt = 0
        self.json_ld: list[str] = []
        self._in_json = False
        self._json_buf = ""
        self.links: list[str] = []
        self.og_image = ""
        self.twitter_card = ""

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        data = {key: value or "" for key, value in attrs}
        if tag == "title":
            self._in_title = True
        elif tag == "meta" and data.get("name") == "description":
            self.description = data.get("content", "")
        elif tag == "meta" and data.get("name") == "robots":
            self.robots = data.get("content", "")
        elif tag == "meta" and data.get("property") == "og:image":
            self.og_image = data.get("content", "")
        elif tag == "meta" and data.get("name") == "twitter:card":
            self.twitter_card = data.get("content", "")
        elif tag == "link" and data.get("rel") == "canonical":
            self.canonical = data.get("href", "")
        elif tag == "h1":
            self._in_h1 = True
            self._h1_buf = ""
        elif tag == "img" and "alt" not in data:
            self.images_missing_alt += 1
        elif tag == "script" and data.get("type") == "application/ld+json":
            self._in_json = True
            self._json_buf = ""
        elif tag == "a" and data.get("href"):
            self.links.append(data["href"])

    def handle_endtag(self, tag: str) -> None:
        if tag == "title":
            self._in_title = False
        elif tag == "h1":
            self._in_h1 = False
            self.h1.append(re.sub(r"\s+", " ", self._h1_buf).strip())
        elif tag == "script" and self._in_json:
            self._in_json = False
            self.json_ld.append(self._json_buf)

    def handle_data(self, data: str) -> None:
        if self._in_title:
            self.title += data
        if self._in_h1:
            self._h1_buf += data
        if self._in_json:
            self._json_buf += data


def html_path(url_path: str) -> Path:
    if url_path == "/":
        return DIST / "index.html"
    return DIST / url_path.strip("/") / "index.html"


def main() -> int:
    errors: list[str] = []
    titles: list[str] = []
    descriptions: list[str] = []

    for required in ["robots.txt", "sitemap.xml", "llms.txt", "404.html"]:
        if not (DIST / required).exists():
            errors.append(f"Missing {required}")

    robots = (DIST / "robots.txt").read_text(encoding="utf-8") if (DIST / "robots.txt").exists() else ""
    for needle in ["Sitemap: https://www.garufidesigns.com/sitemap.xml", "OAI-SearchBot", "GPTBot", "Google-Extended"]:
        if needle not in robots:
            errors.append(f"robots.txt missing {needle}")

    sitemap = (DIST / "sitemap.xml").read_text(encoding="utf-8") if (DIST / "sitemap.xml").exists() else ""
    for path in EXPECTED:
        loc = SITE if path == "/" else f"{SITE}{path}"
        if f"<loc>{loc}</loc>" not in sitemap and f"<loc>{loc.rstrip('/')}</loc>" not in sitemap:
            if path == "/" and "<loc>https://www.garufidesigns.com/</loc>" not in sitemap:
                errors.append(f"sitemap missing {path}")
            elif path != "/":
                errors.append(f"sitemap missing {path}")

    llms = (DIST / "llms.txt").read_text(encoding="utf-8") if (DIST / "llms.txt").exists() else ""
    if "experimental" not in llms.lower() and "not a Google ranking" not in llms:
        errors.append("llms.txt should state that it is experimental")

    for path in EXPECTED:
        file = html_path(path)
        if not file.exists():
            errors.append(f"Missing built page {path}")
            continue
        parser = PageParser()
        parser.feed(file.read_text(encoding="utf-8"))
        titles.append(parser.title.strip())
        descriptions.append(parser.description.strip())
        if not parser.title.strip():
            errors.append(f"{path} missing title")
        if not parser.description.strip():
            errors.append(f"{path} missing description")
        expected_canonical = SITE + ("" if path == "/" else path)
        if path == "/":
            expected_canonical = SITE + "/"
        if parser.canonical.rstrip("/") != expected_canonical.rstrip("/") and parser.canonical != expected_canonical:
            errors.append(f"{path} canonical is {parser.canonical!r}, expected {expected_canonical!r}")
        if len(parser.h1) != 1:
            errors.append(f"{path} has {len(parser.h1)} h1 elements")
        if parser.images_missing_alt:
            errors.append(f"{path} has images without alt")
        if not parser.og_image:
            errors.append(f"{path} missing og:image")
        if parser.twitter_card != "summary_large_image":
            errors.append(f"{path} twitter:card is {parser.twitter_card!r}")
        if not parser.json_ld:
            errors.append(f"{path} missing JSON-LD")
        else:
            try:
                payload = json.loads(parser.json_ld[0])
            except json.JSONDecodeError as exc:
                errors.append(f"{path} malformed JSON-LD: {exc}")
            else:
                graph = payload.get("@graph", [])
                types = {node.get("@type") for node in graph}
                for required_type in ["WebSite", "Organization", "Person"]:
                    if required_type not in types:
                        errors.append(f"{path} JSON-LD missing {required_type}")
        if path.startswith("/services/") and path != "/services/":
            text = file.read_text(encoding="utf-8")
            if "Questions clients usually ask" not in text:
                errors.append(f"{path} missing client questions")
            if "garufides@gmail.com" not in text and "/contact/" not in text:
                errors.append(f"{path} missing contact path")

        for href in parser.links:
            if href.startswith("/") and not href.startswith("//"):
                target = href.split("#", 1)[0]
                if target in {"", "/"}:
                    continue
                if target.endswith((".pdf", ".jpg", ".png", ".svg", ".ico", ".txt", ".xml")):
                    if not (DIST / target.lstrip("/")).exists():
                        errors.append(f"{path} broken asset link {href}")
                    continue
                built = html_path(target if target.endswith("/") else f"{target}/")
                alt = DIST / target.lstrip("/")
                if not built.exists() and not alt.exists() and not (DIST / f"{target.lstrip('/')}.html").exists():
                    errors.append(f"{path} broken internal link {href}")

    duplicate_titles = [title for title, count in Counter(titles).items() if count > 1]
    duplicate_descriptions = [desc for desc, count in Counter(descriptions).items() if count > 1]
    if duplicate_titles:
        errors.append(f"Duplicate titles: {duplicate_titles}")
    if duplicate_descriptions:
        errors.append(f"Duplicate descriptions: {duplicate_descriptions}")

    if errors:
        print("SEO check failed:")
        for error in errors:
            print(f"- {error}")
        return 1

    print(f"SEO check passed for {len(EXPECTED)} indexable pages.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
