#!/usr/bin/env python3
"""Dependency-free checks for the Palladium static website."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import re
import sys
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
SITE_HOST = "www.amlakpalladium.ir"

class PageParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title = False
        self.title_text = ""
        self.description = ""
        self.canonical = ""
        self.robots = ""
        self.h1_count = 0
        self.links = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "title":
            self.title = True
        elif tag == "meta":
            name = (a.get("name") or "").lower()
            if name == "description":
                self.description = a.get("content", "")
            elif name == "robots":
                self.robots = a.get("content", "").lower()
        elif tag == "link" and "canonical" in (a.get("rel") or "").lower().split():
            self.canonical = a.get("href", "")
        elif tag == "h1":
            self.h1_count += 1
        elif tag in ("a", "area") and a.get("href"):
            self.links.append(a["href"])

    def handle_endtag(self, tag):
        if tag == "title":
            self.title = False

    def handle_data(self, data):
        if self.title:
            self.title_text += data

def html_files():
    return sorted(p for p in ROOT.rglob("*.html") if ".git" not in p.parts)

def route_file(url_path, source=None, redirects=None):
    path = unquote(url_path or "/")
    if not path.startswith("/"):
        base = source.parent.relative_to(ROOT) if source else Path(".")
        path = "/" + (base / path).as_posix().lstrip("/")
    path = re.sub(r"/+", "/", path)
    for _ in range(5):
        rel = path.lstrip("/")
        candidates = [ROOT / rel]
        if path.endswith("/"):
            candidates.insert(0, ROOT / rel / "index.html")
        elif not Path(rel).suffix:
            candidates.extend([ROOT / (rel + ".html"), ROOT / rel / "index.html"])
        for candidate in candidates:
            if candidate.is_file():
                return candidate
        if redirects and path in redirects:
            path = redirects[path]
            continue
        return None
    return None

def main():
    errors = []
    warnings = []
    redirects = {}
    redirects_file = ROOT / "_redirects"
    if redirects_file.exists():
        for line in redirects_file.read_text(encoding="utf-8").splitlines():
            parts = line.split()
            if len(parts) >= 2 and not parts[0].startswith("#"):
                redirects[parts[0]] = parts[1]

    sitemap = ROOT / "sitemap.xml"
    if not sitemap.is_file():
        errors.append("sitemap.xml is missing")
        urls = []
    else:
        try:
            xml = ET.parse(sitemap)
            urls = [node.text.strip() for node in xml.findall(".//{*}loc") if node.text]
        except ET.ParseError as exc:
            errors.append(f"sitemap.xml is invalid XML: {exc}")
            urls = []

    sitemap_paths = set()
    for url in urls:
        parsed = urlsplit(url)
        if parsed.scheme not in ("http", "https") or parsed.netloc not in (SITE_HOST, "amlakpalladium.ir"):
            errors.append(f"Unexpected sitemap host or URL: {url}")
            continue
        target = route_file(parsed.path, redirects=redirects)
        if target is None:
            errors.append(f"Sitemap URL has no local file/redirect target: {url}")
            continue
        sitemap_paths.add(target.resolve())
        if target.suffix == ".html":
            page = PageParser()
            page.feed(target.read_text(encoding="utf-8"))
            if "noindex" in page.robots:
                errors.append(f"Noindex page is included in sitemap: {target.relative_to(ROOT)}")

    pages = html_files()
    for file in pages:
        parser = PageParser()
        try:
            parser.feed(file.read_text(encoding="utf-8"))
        except UnicodeDecodeError:
            errors.append(f"HTML is not UTF-8: {file.relative_to(ROOT)}")
            continue
        if file.name != "404.html" and "noindex" not in parser.robots:
            if not parser.title_text.strip():
                warnings.append(f"Missing title: {file.relative_to(ROOT)}")
            if not parser.description.strip():
                warnings.append(f"Missing meta description: {file.relative_to(ROOT)}")
            if not parser.canonical.strip():
                warnings.append(f"Missing canonical: {file.relative_to(ROOT)}")
            if parser.h1_count != 1:
                warnings.append(f"Expected one H1, found {parser.h1_count}: {file.relative_to(ROOT)}")

        for href in parser.links:
            parsed = urlsplit(href.strip())
            if not parsed.path or parsed.scheme or parsed.netloc:
                if parsed.netloc and parsed.netloc.lower() in (SITE_HOST, "amlakpalladium.ir"):
                    target = route_file(parsed.path, source=file, redirects=redirects)
                else:
                    continue
            else:
                target = route_file(parsed.path, source=file, redirects=redirects)
            if target is None:
                errors.append(f"Broken local link {href!r} in {file.relative_to(ROOT)}")

    print(f"Checked {len(pages)} HTML files and {len(urls)} sitemap URLs.")
    print(f"Resolved sitemap targets: {len(sitemap_paths)}")
    print(f"Warnings: {len(warnings)}")
    for item in warnings[:80]:
        print("WARN:", item)
    print(f"Errors: {len(errors)}")
    for item in errors[:120]:
        print("ERROR:", item)
    if errors:
        return 1
    return 0

if __name__ == "__main__":
    sys.exit(main())
