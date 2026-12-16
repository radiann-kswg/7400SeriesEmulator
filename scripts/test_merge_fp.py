import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[1]
MASTER = Path("overview/7400_series_ic_overview.json")


class RarityMergeTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.plans = self.root / "getstarting"
        self.plans.mkdir()
        (self.root / "overview").mkdir()
        (self.root / "scripts").mkdir()
        self.script = self.root / "scripts/merge_fp.py"
        shutil.copyfile(ROOT / "scripts/merge_fp.py", self.script)

    def test_public_catalog_generates_one_rare_entry_for_74x1244(self):
        shutil.copyfile(ROOT / MASTER, self.root / MASTER)
        subprocess.run([sys.executable, self.script], cwd=self.root, check=True)

        catalog = json.loads((self.root / MASTER).read_text(encoding="utf-8"))
        rare_parts = [row["PartNumber"] for row in catalog if row["Rarity"] == "Rare"]
        self.assertEqual(rare_parts.count("74x1244"), 1)
        generated = []
        for path in self.plans.glob("*.json"):
            rows = json.loads(path.read_text(encoding="utf-8"))
            generated.extend(row["PartNumber"] for row in rows)
        self.assertCountEqual(generated, [row["PartNumber"] for row in catalog])
        path = self.plans / "7400_series_ic_purchase_plan_rare.json"
        rare_plan = json.loads(path.read_text(encoding="utf-8"))
        self.assertCountEqual([row["PartNumber"] for row in rare_plan], rare_parts)

    def test_legendary_wishlist_is_separate_and_preserves_existing_fields(self):
        catalog = json.loads((ROOT / MASTER).read_text(encoding="utf-8"))
        ratings = {row["PartNumber"]: row["Rarity"] for row in catalog}
        self.assertEqual(ratings["74x508"], "LegendaryNerd(LU)")
        shutil.copyfile(ROOT / MASTER, self.root / MASTER)
        old = self.plans / "7400_series_ic_purchase_wishlist_very_nerd.json"
        new = self.plans / "7400_series_ic_purchase_wishlist_legendary_nerd.json"
        entry = {"PartNumber": "74x508", "Comments": ["移行テスト"]}
        old.write_text(json.dumps([entry], ensure_ascii=False, indent=2), encoding="utf-8")
        for _ in range(2):
            subprocess.run([sys.executable, self.script], cwd=self.root, check=True)
            for path, allowed in [(old, {"ManiacRare(SSR)", "VeryNerd(UR)"}),
                                  (new, {"LegendaryNerd(LU)"})]:
                rows = json.loads(path.read_text(encoding="utf-8"))
                expected = sorted((pn for pn, r in ratings.items() if r in allowed),
                                  key=lambda pn: int(pn[3:]))
                self.assertEqual([r["PartNumber"] for r in rows], expected)
                if path == new:
                    moved = next(r for r in rows if r["PartNumber"] == "74x508")
                    self.assertEqual(moved["Comments"], entry["Comments"])

    def test_ratings_match_categories_and_usage(self):
        rows = json.loads((ROOT / MASTER).read_text(encoding="utf-8"))
        catalog = {row["PartNumber"]: row for row in rows}
        self.assertEqual(len(catalog), len(rows))
        categorized = []
        for path in (ROOT / "overview/categories").glob("*.json"):
            for item in json.loads(path.read_text(encoding="utf-8")):
                pn = item["PartNumber"]
                categorized.append(pn)
                self.assertEqual(path.stem, catalog[pn]["Category"], pn)
                for key in ("Rarity", "Description", "Description_JP"):
                    self.assertEqual(item[key], catalog[pn][key], pn)
                if catalog[pn].get("FakeCaution") is not None:
                    self.assertIsInstance(catalog[pn]["FakeCaution"], bool)
                    self.assertIs(item["FakeCaution"], catalog[pn]["FakeCaution"], pn)
                else:
                    self.assertIsNone(item.get("FakeCaution"), pn)
                page = ROOT / "usage" / path.stem / pn / f"{pn}.md"
                lines = page.read_text(encoding="utf-8").splitlines()
                for value, label in [(True, "贋作注意"), (False, "贋作注意は不要")]:
                    count = sum(line.startswith(f"- **{label}**") for line in lines)
                    self.assertEqual(count, int(item.get("FakeCaution") is value), pn)
                self.assertEqual([line for line in lines if line.startswith("- **レア度**")],
                                 [f"- **レア度**: `{item['Rarity']}`"], pn)
        self.assertCountEqual(categorized, catalog.keys())

    def test_local_plans_are_disjoint_subsets(self):
        from merge_fp import output_specs

        allowed = {Path(spec.path).name: spec.allowed_rarities
                   for _, spec in output_specs(str(ROOT / "getstarting"))}
        rows = json.loads((ROOT / MASTER).read_text(encoding="utf-8"))
        directory = ROOT / "getstarting"
        if not directory.is_dir():
            self.skipTest("ローカル台帳なし")
        catalog = {item["PartNumber"]: item for item in rows}
        seen = set()
        for path in directory.glob("7400_series_ic_purchase_*.json"):
            self.assertIn(path.name, allowed)
            previous = -1
            for item in json.loads(path.read_text(encoding="utf-8")):
                pn = item["PartNumber"]
                self.assertIn(pn, catalog)
                self.assertNotIn(pn, seen)
                seen.add(pn)
                self.assertGreater(int(pn[3:]), previous, pn)
                previous = int(pn[3:])
                self.assertIn(catalog[pn]["Rarity"], allowed[path.name], pn)
                self.assertEqual(item["Category"], catalog[pn]["Category"], pn)
                if "Rarity" in item:
                    self.assertEqual(item["Rarity"], catalog[pn]["Rarity"], pn)
                if item.get("FakeCaution") is not None:
                    self.assertIsInstance(item["FakeCaution"], bool, pn)
                if catalog[pn].get("FakeCaution") is not None:
                    self.assertIs(item.get("FakeCaution"), catalog[pn]["FakeCaution"], pn)

    def test_fake_caution_distinguishes_false_from_unrated(self):
        from generate_usage_cheatsheets import _render_part_page, load_parts

        rows = [{"PartNumber": f"74x0{i}", "Category": "test", "Rarity": "Rare"}
                for i in range(4)]
        rows[0]["FakeCaution"] = True
        rows[1]["FakeCaution"] = False
        rows[3]["FakeCaution"] = None
        path = self.root / MASTER
        path.write_text(json.dumps(rows, indent=2, ensure_ascii=False), encoding="utf-8")
        subprocess.run([sys.executable, self.script], cwd=self.root, check=True)
        plan = self.plans / "7400_series_ic_purchase_plan_rare.json"
        result = json.loads(plan.read_text(encoding="utf-8"))
        self.assertIs(result[0]["FakeCaution"], True)
        self.assertIs(result[1]["FakeCaution"], False)
        self.assertNotIn("FakeCaution", result[2])
        pages = [_render_part_page(p) for p in load_parts(path)]
        self.assertIn("贋作注意", pages[0])
        self.assertIn("贋作注意は不要", pages[1])
        self.assertNotIn("贋作", pages[2])
        self.assertNotIn("贋作", pages[3])
        self.assertIsNone(result[3].get("FakeCaution"))
        rows[0]["GottenItemsCheck"] = {}
        path.write_text(json.dumps(rows), encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "入手履歴"):
            load_parts(path)

    def test_retired_rarity_is_rejected_before_writing(self):
        row = {"PartNumber": "74x1244", "Category": "01_buffers_inverters", "Rarity": "Rare+"}
        (self.root / MASTER).write_text(json.dumps([row], indent=2, ensure_ascii=False), encoding="utf-8")
        result = subprocess.run([sys.executable, self.script], cwd=self.root, capture_output=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn(b"Unknown Rarity 'Rare+' for PartNumber=74x1244", result.stderr)
        self.assertEqual(list(self.plans.iterdir()), [])
