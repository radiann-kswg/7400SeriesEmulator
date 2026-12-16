"""Read-only adapters to the selected upstream checkout. Invoke with python -B."""
import json
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]


def writes():
    sys.path.insert(0, str(ROOT / "processor"))
    from sim import isa
    from sim.machine import Machine
    from sim.structural import Structural

    values = []
    for a in range(256):
        rom = [isa.encode(isa.LOGI, isa.F_B, a), isa.encode(isa.OUT, 0, 0)]
        m, s = Machine(rom), Structural(rom)
        m.step()
        s.cycle()
        before = s.a
        m.step()
        s.cycle()
        if before != a or m.out != s.out or m.out[0] != a or any(m.out[1:]):
            raise ValueError(f"OUT 0 mismatch at A={a}")
        values.append(m.out[0])
    return values


def schematic(profile):
    source = "structures" if profile == "xor_from_nand" else "structure4000"
    sys.path.insert(0, str(ROOT / source / "scripts"))
    import verify_logic as logic
    import figures_gates

    class Record(logic.Sim):
        def __init__(self, *args):
            super().__init__(*args)
            self.rows = []

        def apply(self, env):
            super().apply(env)
            self.rows.append({k: v for k, v in env.items() if v is not None})

        def get(self, key):
            value = super().get(key)
            self.rows[-1][key] = value if value is not None else "Z"
            return value

    (path,) = [p for p in figures_gates.SPECS if Path(p).stem == profile]
    tmp = ROOT / ".temp"
    tmp.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=tmp) as d:
        logic.TMP = d
        sim = Record(*logic.load(logic.export_netlist(logic.find_cli(), path)))
        count = figures_gates.SPECS[path](sim)
    if count != len(sim.rows) or not count:
        raise ValueError("No complete test")
    # Replace only KiCad-generated internal labels for the Digital test table.
    aliases = {n: f"Internal{i}" for i, n in enumerate(sorted(sim.val)) if n.startswith("Net-")}
    parts = []
    for ref, (lib, kind) in sorted(sim.comps.items()):
        if lib != "structures" or kind not in ("NOT", "NAND2", "TG", "TG_N"):
            raise ValueError(f"Unsupported gate {ref}: {lib}/{kind}")
        pins = {pin: aliases.get(n, n) for (r, pin), n in sim.pin_net.items() if r == ref}
        parts.append(dict(ref=ref, kind=kind, pins=pins))
    return {"parts": parts, "rows": sim.rows}


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Assertions required")
    name = sys.argv[1]
    print(json.dumps(writes() if name == "reg8_574" else schematic(name)))
