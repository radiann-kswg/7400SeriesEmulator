// Optional local experiment. Supply an external checkout of Chip Hippo.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

if (!process.argv[2]) throw Error('Pass the Chip Hippo checkout directory')
const load = file => import(pathToFileURL(resolve(process.argv[2], file)))
const web = file => load('src/web/scripts/' + file + '.js')
const { Bench, LAYOUT } = await load('scripts/demo-bench.mjs')
const { centreDocument, assertClean, assertPlaceable, validateDemo } = await load('scripts/demo-build.mjs')
const { partDef } = await web('catalog/index')
const { pullDownOhms, ledSeriesOhms } = await web('catalog/families')
const { normalizeDocument } = await web('model/desk-doc')
const { normalizeProject, projectForFile, PROJECT_VERSION } = await web('model/project-doc')

function build(refs) {
  const b = new Bench()
  b.power()
  const defaults = [true, false]
  const labels = ['A', 'B']
  const switches = labels.map((label, i) => b.slideSwitch({
    ...LAYOUT.switchSlot(i ? 5 : 0, false), label, name: label, on: defaults[i],
    pullOhms: pullDownOhms(partDef(refs[0])),
  }))
  const leds = refs.map((ref, i) => {
    const def = partDef(ref)
    const gate = def.logic.units[0]
    assert.equal(gate.fn, i ? 'AND' : 'XOR')
    const chip = b.chip(ref, 18 + i * 14)
    gate.inputs.forEach((pin, j) => b.join(switches[j].hole, chip.holeOf(pin), 'input'))
    for (const pin of def.pins) {
      if (pin.role === 'input' && !gate.inputs.includes(pin.n)) b.tie(chip.holeOf(pin.n), '-')
    }
    const led = b.led({ half: i ? 'upper' : 'lower', col: 47 + i * 7, label: i ? 'Carry' : 'Sum',
      color: i ? 'red' : 'green', ohms: ledSeriesOhms(def) })
    b.join(chip.holeOf(gate.output), led.hole, 'output')
    return led
  })
  const ref = refs.join(' + ')
  b.caption(ref + '\nA + B: green = sum, red = carry')
  const doc = centreDocument(normalizeDocument(b.document()))
  // Keep the lower labels clear of the rail in the exported view.
  for (const label of doc.annotations) {
    if (label.text === 'B' || label.text === 'Sum') label.y += 2
  }
  assertClean(b.document(), doc, ref)
  assertPlaceable(doc, ref)
  const table = [[0,0], [1,0], [1,0], [0,1]]
  const spec = { ref, expect: ([a,b]) => table[2 * Number(a) + Number(b)] }
  const bench = { doc, switches, leds, labels, defaults, spec }
  // Negative control: swapping the two indicators must fail.
  assert.throws(() => validateDemo({ ...bench, leds: [...leds].reverse() }), /expected LEDs/)
  return bench
}

const benches = [build(['74LS86', '74LS08']), build(['CD4030B', 'CD4081B'])]
const tabs = benches.map(({ spec, doc }, i) => ({ id: 't' + (i + 1), name: spec.ref, doc }))
const project = normalizeProject({ name: 'Half adder', tabs, activeTab: 't1', nextIndex: 3 })
const data = JSON.stringify({ version: PROJECT_VERSION, ...projectForFile(project) }, null, 2)
const loaded = normalizeProject(JSON.parse(data))
assert.equal(loaded.tabs.length, benches.length)
for (const [i, tab] of loaded.tabs.entries()) {
  const doc = normalizeDocument(tab.doc)
  assertClean(benches[i].doc, doc, tab.name)
  assertPlaceable(doc, tab.name)
  const result = validateDemo({ ...benches[i], doc })
  assert.equal(result, '4 input combinations')
  console.log(tab.name, result, 'PASS')
}
mkdirSync('.temp', { recursive: true })
writeFileSync('.temp/half-adder.chiphippo', data + '\n')
