"""端子図の範囲、照合記録、再生成を検査する。"""
import unittest
from xml.etree import ElementTree

from check_pin_figures import figure_errors
from make_pin_diagrams import ROOT, check_package, draw, load, parse, update


class PinDiagramsTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = {r["part"]: r for r in load(ROOT / "docs/design/pinouts.json")}
        cls.gate = cls.rows["74x00"]
        cls.quip = cls.rows["74x481"]

    def test_all_sources_render(self):
        for row in self.rows.values():
            with self.subTest(part=row["part"]):
                svg = ElementTree.fromstring(draw(row))
                self.assertIn(row["variant"], svg.findtext("{*}title"))
                self.assertTrue(svg.findtext("{*}desc"))

    def test_reject_ambiguous_connections(self):
        for change in ({"pins": self.gate["pins"] + " 1:B:input"},
                       {"pins": "1:NC:nc 7:GND:ground 14:VCC:power", "wires": ["1|信号"]},
                       {"wires": ["1,1|重複"]}, {"wires": ["15|範囲外"]},
                       {"package": "SOIC-14"}, {"package": "TO-5-12"},
                       {"page": 0}, {"confidence": 84}):
            with self.subTest(change=change), self.assertRaises(ValueError):
                parse(self.gate | change)

    def test_control_and_supply_are_distinct(self):
        pins, wires, _ = parse(self.rows["74x166"])
        self.assertEqual(pins[15], ("/LOAD", "input"))
        self.assertEqual(pins[16], ("VCC", "power"))
        self.assertIn(15, wires[1][0])
        self.assertTrue(all(16 not in group for group, _ in wires))
        for pn, expected in (("74x125", "/1OE"), ("74x126", "1OE"), ("74x245", "/OE")):
            pins, wires, _ = parse(self.rows[pn])
            self.assertEqual(pins[wires[0][0][0]], (expected, "input"))
            self.assertTrue(wires[0][1].startswith(expected + " "))

    def test_output_stages(self):
        for pn, role in (("74x05", "open_drain"), ("74x06", "open_collector"),
                         ("74x07", "open_drain"), ("74x469", "tri_state")):
            pins, _, _ = parse(self.rows[pn])
            outputs = [r for name, r in pins.values() if name.endswith("Y") or name.startswith("Q")]
            self.assertEqual(outputs, [role] * (8 if pn == "74x469" else 6))

    def test_structure_figure_matches_pins_wires_and_source(self):
        sample = self.gate | {"part": "X", "variant": "Example", "package": "DIP-14",
                              "pins": "1:/OE:input 7:GND:ground 14:VCC:power",
                              "wires": ["1|出力許可"], "page": 3}
        alt = "Example（DIP-14）の上面から見た端子配置。1 番 /OE、7 番 GND、14 番 VCC。配線例: A（1 番）出力許可。"
        text = (f"![{alt}](../docs/design/images/parts/X/pins.png)\n\n"
                f"端子図: [資料]({sample['url']}#page=3) PDF 3 頁")
        self.assertEqual(list(figure_errors(sample, text)), [])
        for old, new in (("/OE", "OE"), ("A（1 番）", "A（14 番）"), ("#page=3", "#page=5"),
                         ("PDF 3", "PDF 2"), ("DIP-14", "DIP-16"), ("/X/", "/Y/")):
            with self.subTest(old=old):
                self.assertTrue(list(figure_errors(sample, text.replace(old, new))))

    def test_is_dip(self):
        check_package({}, self.gate)
        check_package({"isDIP": True}, self.gate)
        check_package({"isDIP": None}, self.quip)
        for value, row in ((None, self.gate), (False, self.quip), (False, self.gate), ("true", self.gate)):
            with self.assertRaises(ValueError):
                check_package({"isDIP": value}, row)

    def test_quip_stagger(self):
        svg = ElementTree.fromstring(draw(self.quip))
        pads = [c for c in svg.findall("{*}circle") if c.get("r") == "6"]
        self.assertEqual(len(pads), 48)
        self.assertEqual([pads[i].get("cx") for i in [0, 1, 47, 46]], ["204", "184", "412", "432"])
        self.assertEqual(pads[0].get("cy"), pads[47].get("cy"))
        self.assertEqual(pads[1].get("cy"), pads[46].get("cy"))

    def test_regenerate_and_hold(self):
        text = "# 例\n\n## 資料を開く\n\n出典\n\n## 動作\n\n- [ ] **ピン配置**（DIP/SOIC/TSSOP など）\n"
        result = update(text, self.gate)
        self.assertEqual(result, update(result, self.gate))
        self.assertIn("[x] **ピン配置**", result)
        pending = update(result, None, "照合待ち")
        self.assertNotIn("pinout.png", pending)
        self.assertEqual(pending, update(text, None, "照合待ち"))
        partial = update(result, self.rows["74x334"])
        self.assertIn("入力記号の確定を保留", partial)
        self.assertIn("23 `IN*`", partial)
        with self.assertRaises(ValueError):
            parse(self.rows["74x334"] | {"wires": ["23|信号"]})
        self.assertIn("[ ] **ピン配置**", partial)
