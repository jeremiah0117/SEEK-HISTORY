#!/usr/bin/env python3
"""Repository-local verification; no network for static checks.
Optional browser QA: python -m pip install playwright; python -m playwright install chromium
Run: python verify_reader.py --browser (from any directory).
This is a developer test only; HTML uses no external packages.
"""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import unquote, urlsplit
from hashlib import sha1
import argparse, json, re, zipfile, os
import xml.etree.ElementTree as ET

BASE = Path(__file__).resolve().parent
ROOT = BASE.parents[4]
CAT = json.loads((ROOT / "catalog.json").read_text(encoding="utf-8"))
WORK = next(w for p in CAT["projects"] for w in p["works"] if w["id"] == "shittim")
NS = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
ROLES = ["balaam","balak","joha","orpah","abidan","moses","zimri","cozbi","phinehas","oshna"]
PAGES = [BASE / "index.html", *(BASE / "characters" / (n+".html") for n in ROLES), BASE / "host/index.html", BASE / "clues/index.html"]
def check(ok, msg):
    if not ok:
        raise AssertionError(msg)
def git_blob(data):
    return sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()
class Parsed(HTMLParser):
    def __init__(self, s):
        super().__init__(convert_charrefs=True)
        self.links, self.ids, self.paras, self.count = [], set(), [], {}
        self.active = None
        self.feed(s)
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        self.count[tag] = self.count.get(tag, 0) + 1
        if "id" in a: self.ids.add(a["id"])
        self.links.extend(a[k] for k in ("href","src") if k in a)
        if "data-word-p" in a:
            check(self.active is None, "Nested Word paragraph")
            self.active = (tag, int(a["data-word-p"]), [])
    def handle_data(self, s):
        if self.active: self.active[2].append(s)
    def handle_endtag(self, tag):
        if self.active and tag == self.active[0]:
            self.paras.append((self.active[1], "".join(self.active[2])))
            self.active = None
def read(p):
    return p.read_bytes().decode("utf-8")
def static():
    for o in WORK["originals"]:
        p = ROOT / o["path"]
        check(git_blob(p.read_bytes()) == o["git_blob_sha"], f"Original SHA: {p}")
    role_orig = [o for o in WORK["originals"] if o["path"].endswith(".html")]
    for id, o in zip(ROLES, role_orig):
        original = re.search(r"<body(?:\s[^>]*)?>([\s\S]*?)</body>", read(ROOT / o["path"]), re.I).group(1)
        enhanced = read(BASE / "characters" / (id+".html")).split("<!-- ORIGINAL_BODY_START -->")[1].split("<!-- ORIGINAL_BODY_END -->")[0]
        check(original == enhanced, f"Character body: {id}")
    for html, o in [(BASE/"host/index.html", WORK["originals"][1]),(BASE/"clues/index.html", WORK["originals"][0])]:
        with zipfile.ZipFile(ROOT/o["path"]) as z:
            body = ET.fromstring(z.read("word/document.xml")).find("w:body", NS)
        orig = ["".join(t.text or "" for t in p.findall(".//w:t",NS)) for p in body.findall(".//w:p",NS)]
        s = read(html).split("<!-- ORIGINAL_WORD_BODY_START -->")[1].split("<!-- ORIGINAL_WORD_BODY_END -->")[0]
        p = Parsed(s)
        check(p.paras == list(enumerate(orig)), f"Word paragraphs: {html}")
        for xml_tag, html_tags in [("tbl",["table"]),("tr",["tr"]),("tc",["td","th"])]:
            check(len(body.findall(".//w:"+xml_tag,NS)) == sum(p.count.get(t,0) for t in html_tags), f"Table structure: {html}, {xml_tag}")
    parsed = {p: Parsed(read(p)) for p in PAGES}
    paths = set()
    for page, parser in parsed.items():
        for link in parser.links:
            u = urlsplit(link)
            check(not u.scheme and not u.netloc, f"Non-local URL: {page}: {link}")
            target = (page.parent / unquote(u.path)).resolve() if u.path else page
            check(target.is_file() and target.is_relative_to(ROOT), f"Broken link: {page}: {link}")
            paths.add(target)
            if u.fragment:
                check(target.suffix == ".html" and unquote(u.fragment) in Parsed(read(target)).ids, f"Broken anchor: {page}: {link}")
    print(f"STATIC PASS: {len(WORK['originals'])} original blobs, {len(ROLES)} exact character bodies, 2 Word documents, {len(PAGES)} pages, {len(paths)} unique local link targets")
def browser():
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--disable-dev-shm-usage'])
        for viewport in [{"width":1366,"height":900},{"width":390,"height":844}]:
            ctx = br.new_context(viewport=viewport, offline=True)
            for path in PAGES:
                page = ctx.new_page()
                errors, remote = [], []
                page.on("pageerror", lambda e: errors.append(str(e)))
                page.on("request", lambda r: remote.append(r.url) if r.url.startswith(("http:","https:")) else None)
                page.goto(path.as_uri(), wait_until="load")
                check(page.locator("main").count()==1, f"Main: {path}")
                check(page.evaluate("document.documentElement.scrollWidth <= innerWidth + 2"), f"Horizontal overflow: {path}, {viewport}")
                if path != PAGES[0]:
                    check(page.locator(".sh-toc-links a").count()>0, f"TOC: {path}")
                    page.locator('[data-action="larger"]').click()
                    check(page.locator("[data-size-label]").inner_text() != "100%", f"Scale: {path}")
                    page.locator('[data-action="reset"]').click()
                    page.locator('[data-action="theme"]').click()
                    check(page.locator("html").get_attribute("data-theme") in ["dark","light"], f"Theme: {path}")
                    page.locator(".sh-toc-links a").first.click()
                    check(page.evaluate("location.hash.length > 1"), f"Anchor: {path}")
                if path == PAGES[-1]:
                    page.locator("[data-clue-select]").select_option("1")
                    check(page.locator("[data-clue-index]:visible").count()==1, "Clue selection")
                    page.locator("[data-clue-next]").click()
                    check(page.locator("[data-clue-select]").input_value()=="2", "Next clue")
                    page.locator('.sh-toc-links a[href="#clue-3"]').click()
                    check(page.locator("[data-clue-select]").input_value()=="3", "Clue TOC")
                    page.emulate_media(media="print")
                    check(page.locator("[data-clue-index]:visible").count()==12, "Print all clues")
                check(not errors and not remote, f"Page errors or external request: {path}: {errors} {remote}")
                page.close()
            ctx.close()
        br.close()
    print("BROWSER PASS: Chromium desktop/mobile offline; UI interactions and print visibility checked. Physical print and visual art review still require review.")
if __name__ == "__main__":
    a=argparse.ArgumentParser()
    a.add_argument("--browser", action="store_true")
    args=a.parse_args()
    static()
    if args.browser: browser()
