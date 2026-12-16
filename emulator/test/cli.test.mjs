import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

function run(...args) {
  return spawnSync(process.execPath, ['cli.mjs', ...args], {
    cwd: new URL('../', import.meta.url), encoding: 'utf8'
  })
}

test('NAND: four settled samples, simultaneous inputs and a named driver', () => {
  const r = run('run', 'examples/nand.json')
  assert.equal(r.status, 0, r.stderr)
  const { frames } = JSON.parse(r.stdout)
  assert.deepEqual(frames.map(f => f.values.Y), [1, 1, 1, 0])
  assert.ok(!frames[2].changes.some(c => c.net === 'Y'))
  assert.deepEqual(frames[3].changes.at(-1).drivers, ['U1.out'])
  assert.equal(run('run', 'examples/nand.json', '--csv').stdout.trim().split('\n').length, 5)
})
