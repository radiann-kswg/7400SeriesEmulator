import json
import unittest

import export_tile_catalog as etc


class TileCatalogTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalog = etc.build()

    def test_index_json_is_current_and_matches_boms(self):
        self.assertEqual(etc.check(self.catalog)[0], [])

    def test_every_tile_board_is_listed(self):
        listed = {t["tile"] for t in self.catalog["tiles"]}
        on_disk = {d.name for d in etc.TILES.iterdir() if (d / f"{d.name}_tile.kicad_pcb").exists()}
        self.assertEqual(listed, on_disk)

    def test_contacts_follow_insertion_rule(self):
        for t in self.catalog["tiles"]:
            n = t["package_pins"]
            self.assertEqual(len(t["contacts"]), 20, t["tile"])
            for c in t["contacts"]:
                k, pin = c["contact"], c["pin"]
                if pin is None:
                    self.assertEqual(c["cell"], "unused", (t["tile"], k))
                else:
                    self.assertEqual(k, pin if pin <= n // 2 else pin + 20 - n, (t["tile"], k))

    def test_pull_up_leds_are_red_and_lit_on_low(self):
        for t in self.catalog["tiles"]:
            for c in t["contacts"]:
                if c["cell"] != "led":
                    continue
                pull_up = "active_low" in c["attr"] or c["dir"] == "open_collector"
                self.assertEqual(c["led"]["lit_when"], "L" if pull_up else "H", (t["tile"], c["contact"]))
                self.assertEqual(c["led"]["color"], "red" if pull_up else "white", (t["tile"], c["contact"]))

    def test_output_is_plain_json(self):
        json.dumps(self.catalog, ensure_ascii=False)

    def test_only_validated_adjacent_clock_pair_is_enabled(self):
        gt = etc.gt
        p = gt.load_part("74x595")
        self.assertEqual([k for k, v in gt.cells(p).items() if v == "clk"], [15, 16])
        gt.check_clock_contacts(p)
        with self.assertRaises(SystemExit):
            gt.check_clock_contacts(dict(p, part="other"))
        p["attrs"][14] = ["clock"]
        with self.assertRaises(SystemExit):
            gt.check_clock_contacts(p)

    def test_complement_outputs_follow_voltage(self):
        tile = etc.tile_entry("74x74")
        inverse = [c for c in tile["contacts"] if "complement" in c.get("attr", [])]
        self.assertEqual([c["pin"] for c in inverse], [6, 8])
        for c in inverse:
            self.assertEqual((c["led"]["color"], c["led"]["lit_when"]), ("white", "H"))


if __name__ == "__main__":
    unittest.main()
