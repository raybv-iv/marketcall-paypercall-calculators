import json
import re
import unittest
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"

ALLOWED_EMAILS = {
    "290066404+raybv-iv@users.noreply.github.com",
    "290066404+raybv-iv@users.noreply.github.com",
}

PAGES = [
    "index.html",
    "commercial-trucking-insurance.html",
    "emergency-hvac-roofing-plumbing.html",
]


class PpcHtmlAuditor(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tables = 0
        self.tel_links = []
        self.tel_inputs = 0
        self.json_ld = []
        self._in_ld = False
        self._buf = []

    def handle_starttag(self, tag, attrs):
        amap = dict(attrs)
        if tag == "table":
            self.tables += 1
        elif tag == "a" and (amap.get("href", "").startswith("tel:") or "290066404+raybv-iv@users.noreply.github.com" in amap.get("href", "") or "apify.com/rbviv-systems/" in amap.get("href", "")):
            self.tel_links.append(amap["href"])
        elif tag == "input" and amap.get("type", "").lower() == "tel":
            self.tel_inputs += 1
        elif tag == "script" and amap.get("type") == "application/ld+json":
            self._in_ld = True
            self._buf = []

    def handle_data(self, data):
        if self._in_ld:
            self._buf.append(data)

    def handle_endtag(self, tag):
        if tag == "script" and self._in_ld:
            self._in_ld = False
            self.json_ld.append("".join(self._buf))


class TestArchive3Validation(unittest.TestCase):
    def test_pages_json_ld_tables_and_zero_tcpa_lead_capture(self):
        for fname in PAGES:
            fpath = PUBLIC / fname
            self.assertTrue(fpath.exists(), f"Missing {fname}")
            auditor = PpcHtmlAuditor()
            auditor.feed(fpath.read_text("utf-8"))
            self.assertGreaterEqual(auditor.tables, 1, f"{fname} missing HTML <table>")
            self.assertGreaterEqual(len(auditor.tel_links), 1, f"{fname} missing inbound tel: CTA")
            self.assertEqual(auditor.tel_inputs, 0, f"{fname} must have ZERO outbound phone capture inputs")
            ld = json.loads(auditor.json_ld[0])
            types = {n.get("@type") for n in ld.get("@graph", [])}
            self.assertIn("WebApplication", types)
            self.assertIn("FAQPage", types)

    def test_dual_hosting_and_studio_hygiene(self):
        raw = re.sub(r"^\s*//.*$", "", (ROOT / "wrangler.jsonc").read_text("utf-8"), flags=re.MULTILINE)
        self.assertEqual(json.loads(raw)["pages_build_output_dir"], "./public")
        wf = (ROOT / ".github" / "workflows" / "pages.yml").read_text("utf-8")
        self.assertIn("./public", wf)

        email_re = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
        for path in [x for x in ROOT.rglob("*") if ".git" not in x.parts]:
            if not path.is_file() or "__pycache__" in path.parts or path.suffix == ".pyc" or path.name == "validate_site.py":
                continue
            txt = path.read_text("utf-8", errors="ignore")
            for bad in (r"\[TBD\]", r"\[Insert\s+", r"Lorem\s+ipsum", r"844-555-019\d", r"\+1844555019\d"):
                self.assertIsNone(re.search(bad, txt, re.I))
            for em in email_re.findall(txt):
                self.assertIn(em, ALLOWED_EMAILS)


if __name__ == "__main__":
    unittest.main()
