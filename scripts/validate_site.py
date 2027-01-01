#!/usr/bin/env python3
"""Dependency-free quality checks for the Palladium static website."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import json
import re
import shutil
import subprocess
import sys
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
SITE_HOSTS = {"www.amlakpalladium.ir", "amlakpalladium.ir"}

class PageParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.in_title = False
        self.title_text = ""
        self.description = ""
        self.canonical = ""
        self.robots = ""
        self.viewport = ""
        self.h1_count = 0
        self.links = []
        self.assets = []
        self.ids = set()
        self.duplicate_ids = set()
        self.duplicate_attrs = set()
        self.images_without_alt = 0
        self.jsonld = []
        self._jsonld_active = False
        self._jsonld_text = []

    def handle_starttag(self, tag, attrs):
        attr_names = [name for name, _ in attrs]
        duplicates = {name for name in attr_names if attr_names.count(name) > 1}
        if duplicates:
            self.duplicate_attrs.update(duplicates)
        a = dict(attrs)
        if a.get("id"):
            if a["id"] in self.ids:
                self.duplicate_ids.add(a["id"])
            self.ids.add(a["id"])
        if tag == "title":
            self.in_title = True
        elif tag == "meta":
            name = (a.get("name") or "").lower()
            if name == "description":
                self.description = a.get("content", "")
            elif name == "robots":
                self.robots = a.get("content", "").lower()
            elif name == "viewport":
                self.viewport = a.get("content", "")
        elif tag == "link" and "canonical" in (a.get("rel") or "").lower().split():
            self.canonical = a.get("href", "")
        elif tag == "h1":
            self.h1_count += 1
        elif tag in ("a", "area") and a.get("href"):
            self.links.append((a["href"], a))
        if tag in ("img", "script", "iframe", "source", "video", "audio", "input") and a.get("src"):
            self.assets.append(a["src"])
        if tag == "link" and a.get("href") and set((a.get("rel") or "").lower().split()) & {"stylesheet", "icon", "manifest", "preload"}:
            self.assets.append(a["href"])
        if tag == "img" and "alt" not in a:
            self.images_without_alt += 1
        if tag == "script" and (a.get("type") or "").lower() == "application/ld+json":
            self._jsonld_active = True
            self._jsonld_text = []

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        elif tag == "script" and self._jsonld_active:
            self.jsonld.append("".join(self._jsonld_text))
            self._jsonld_active = False
            self._jsonld_text = []

    def handle_data(self, data):
        if self.in_title:
            self.title_text += data
        if self._jsonld_active:
            self._jsonld_text.append(data)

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
    errors, warnings = [], []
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
            urls = [n.text.strip() for n in xml.findall(".//{*}loc") if n.text]
        except ET.ParseError as exc:
            errors.append(f"sitemap.xml is invalid XML: {exc}")
            urls = []

    sitemap_targets = set()
    for url in urls:
        parsed = urlsplit(url)
        if parsed.scheme not in ("http", "https") or parsed.netloc not in SITE_HOSTS:
            errors.append(f"Unexpected sitemap host or URL: {url}")
            continue
        target = route_file(parsed.path, redirects=redirects)
        if target is None:
            errors.append(f"Sitemap URL has no local file/redirect target: {url}")
            continue
        sitemap_targets.add(target.resolve())
        if target.suffix == ".html":
            page = PageParser()
            page.feed(target.read_text(encoding="utf-8"))
            if "noindex" in page.robots:
                errors.append(f"Noindex page is included in sitemap: {target.relative_to(ROOT)}")

    pages = html_files()
    jsonld_blocks = 0
    for file in pages:
        parser = PageParser()
        try:
            parser.feed(file.read_text(encoding="utf-8"))
        except (UnicodeDecodeError, OSError) as exc:
            errors.append(f"Cannot read HTML {file.relative_to(ROOT)}: {exc}")
            continue

        if file.name != "404.html" and "noindex" not in parser.robots:
            if not parser.title_text.strip():
                warnings.append(f"Missing title: {file.relative_to(ROOT)}")
            if not parser.description.strip():
                warnings.append(f"Missing meta description: {file.relative_to(ROOT)}")
            if not parser.canonical.strip():
                warnings.append(f"Missing canonical: {file.relative_to(ROOT)}")
            if not parser.viewport.strip():
                warnings.append(f"Missing viewport: {file.relative_to(ROOT)}")
            if parser.h1_count != 1:
                warnings.append(f"Expected one H1, found {parser.h1_count}: {file.relative_to(ROOT)}")
        if parser.images_without_alt:
            warnings.append(f"{parser.images_without_alt} image(s) without alt attribute: {file.relative_to(ROOT)}")
        if parser.duplicate_ids:
            warnings.append(f"Duplicate IDs {sorted(parser.duplicate_ids)}: {file.relative_to(ROOT)}")
        if parser.duplicate_attrs:
            warnings.append(f"Duplicate HTML attributes {sorted(parser.duplicate_attrs)}: {file.relative_to(ROOT)}")

        for raw in parser.jsonld:
            jsonld_blocks += 1
            try:
                json.loads(raw)
            except json.JSONDecodeError as exc:
                errors.append(f"Invalid JSON-LD in {file.relative_to(ROOT)}: {exc}")

        for href, attrs in parser.links:
            parsed = urlsplit(href.strip())
            if parsed.scheme or parsed.netloc:
                if parsed.netloc and parsed.netloc.lower() in SITE_HOSTS:
                    target = route_file(parsed.path, source=file, redirects=redirects)
                    if target is None:
                        errors.append(f"Broken same-site link {href!r} in {file.relative_to(ROOT)}")
                elif parsed.scheme in ("http", "https") and parsed.netloc:
                    rel = set((attrs.get("rel") or "").lower().split())
                    if attrs.get("target") == "_blank" and not ({"noopener", "noreferrer"} & rel):
                        warnings.append(f"External _blank link lacks noopener/noreferrer: {file.relative_to(ROOT)}")
                continue
            if not parsed.path:
                continue
            target = route_file(parsed.path, source=file, redirects=redirects)
            if target is None:
                errors.append(f"Broken local link {href!r} in {file.relative_to(ROOT)}")

        for asset in parser.assets:
            parsed = urlsplit(asset.strip())
            if parsed.scheme or parsed.netloc or not parsed.path:
                continue
            if route_file(parsed.path, source=file, redirects=redirects) is None:
                errors.append(f"Missing local asset {asset!r} in {file.relative_to(ROOT)}")

    js_files = sorted(p for p in ROOT.rglob("*.js") if ".git" not in p.parts)
    node = shutil.which("node")
    if node:
        for js in js_files:
            result = subprocess.run([node, "--check", str(js)], capture_output=True, text=True)
            if result.returncode:
                errors.append(f"JavaScript syntax error in {js.relative_to(ROOT)}: {(result.stderr or result.stdout).strip()}")
    else:
        warnings.append("Node.js is unavailable; JavaScript syntax checks were skipped.")

    print(f"Checked {len(pages)} HTML files, {len(js_files)} JavaScript files and {len(urls)} sitemap URLs.")
    print(f"Resolved sitemap targets: {len(sitemap_targets)}; JSON-LD blocks parsed: {jsonld_blocks}")
    print(f"Warnings: {len(warnings)}")
    for item in warnings[:120]:
        print("WARN:", item)
    print(f"Errors: {len(errors)}")
    for item in errors[:160]:
        print("ERROR:", item)
    return 1 if errors else 0

if __name__ == "__main__":
    sys.exit(main())
