"""公開マスターと、使用例の資料案内をオフラインで照合する。"""

import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
USAGE = ROOT / "usage"


def read(path):
    return path.read_text(encoding="utf-8")


def records(name):
    rows = json.loads(read(ROOT / "overview" / name))
    return {row["PartNumber"]: row for row in rows}


class UsageReferenceTest(unittest.TestCase):
    def test_dip(self):
        parts = records("7400_series_ic_overview.json")
        self.assertIs(parts["74x481"]["isDIP"], True)  # QUIP と DIP が併存
        self.assertIs(parts["74x306"]["isDIP"], False)
        pins = json.loads(read(ROOT / "docs/design/pinouts.json"))
        for pin in pins:
            if "DIP-" in pin["package"]:
                self.assertIs(parts[pin["part"]]["isDIP"], True, pin["part"])

    def test_sources(self):
        rows = json.loads(read(ROOT / "datasheets" / "datasheet_sources.json"))
        self.assertEqual(len(rows), len({row["PartNumber"] for row in rows}))
        for row in rows:
            sources = row["Sources"]
            numbers = [s["ExactPartNumber"] for s in sources]
            self.assertEqual(len(set(numbers)), len(numbers), row["PartNumber"])
            for source in sources:
                if source.get("Sha256"):
                    self.assertRegex(source["Sha256"], r"^[0-9a-f]{64}$")

    def test_catalog_links(self):
        parts = records("7400_series_ic_overview.json")
        categories = {row["Category"] for row in parts.values()}
        indexes = {cat: records(f"categories/{cat}.json") for cat in categories}
        notes = read(USAGE / "datasheet-notes.md")
        guide = read(USAGE / "datasheets.md")
        anchors = set(re.findall(r"^## (74x\d+)$", notes, re.MULTILINE))
        linked = set()
        without_diagram = set()
        missing = object()
        for number, row in parts.items():
            with self.subTest(part=number):
                cat = row["Category"]
                if row.get("isDIP") is not None:
                    self.assertIsInstance(row["isDIP"], bool)
                self.assertIs(indexes[cat][number].get("isDIP", missing), row.get("isDIP", missing))
                entry = USAGE / cat / number / f"{number}.md"
                text = read(entry)
                for field in ("Description", "Description_JP"):
                    self.assertEqual(indexes[cat][number][field], row[field])
                    self.assertIn(row[field], text)
                self.assertEqual(text.count("\n## 資料を開く\n"), 1)
                section = text.split("## 資料を開く\n")[1].split("\n## ")[0]
                self.assertIn(f"/7400SeriesStructures/blob/main/parts/{number}.md)", section)
                self.assertIn("(../../datasheets.md)", section)
                self.assertNotIn("getstarting/", text)
                self.assertNotIn("TODO", section)
                if "動作例の照合" in text:
                    evidence = next(line for line in text.splitlines() if "動作例の照合" in line)
                    first_page = re.search(r"PDF p+\. *(\d+)", evidence)
                    self.assertIn(f"#page={first_page[1]})", section)
                    self.assertIn(evidence.split("`")[1], section)
                else:
                    without_diagram.add(number)
                    self.assertIn("## 使いどころと確認点", text)
                if "個別資料未確認" not in section:
                    self.assertRegex(section, r"\]\(https://[^) ]+#page=[1-9]\d*\)")
                for title, href in re.findall(r"\[([^]]+)\]\(([^) ]+)\)", section):
                    if "#page=" in href:
                        page = int(href.split("#page=")[1])
                        self.assertGreater(page, 0)
                        self.assertTrue(title.endswith(f" {page} 頁"), (title, href))
                    if href.startswith("https://"):
                        continue
                    local, _, fragment = href.partition("#")
                    file = (entry.parent / local).resolve()
                    self.assertTrue(file.is_relative_to(USAGE) and file.is_file(), href)
                    if fragment:
                        self.assertEqual(fragment, number)
                        self.assertIn(fragment, anchors)
                        linked.add(fragment)
        self.assertEqual(anchors, linked)
        self.assertEqual(without_diagram, set(re.findall(r"^\| \[(74x\d+)\]", guide, re.MULTILINE)))


if __name__ == "__main__":
    unittest.main()
