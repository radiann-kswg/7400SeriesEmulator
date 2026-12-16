import { test } from 'node:test'
import assert from 'node:assert/strict'
import { vectors, verifyRows } from '../cases.mjs'
import { testFile, requirePass } from '../digital.mjs'

test('a missing test, ambiguous X, nonzero exit and a false positive cannot pass', () => {
  assert.throws(() => verifyRows({inputs:['A'],outputs:['Q'],rows:[]}))
  assert.throws(() => verifyRows({inputs:['A'],outputs:['Q'],rows:[{A:0,Q:'X'}]}))
  assert.throws(() => requirePass('out', 0, ''))
  assert.throws(() => requirePass('out', 1, 'out: passed'))
  assert.throws(() => requirePass('out', 0, 'out: passed\nout: failed'))
  assert.throws(() => requirePass('out', 0, 'wrong: passed'))
  requirePass('out', 0, 'out: passed\n')
})
test('the test is based on the spec and preserves disabled Z', () => {
  const suite = vectors('reg8_574')
  const xml = testFile(suite)
  assert.match(xml, /z z z z z z z z/)
  assert.equal(suite.rows.at(-1).Q0, 1)
})
test('OUT distinguishes carry with valid zero from retained carry during reset', () => {
  const {rows} = vectors('out')
  assert.ok(rows.some(r=>r.O_C===1 && r.VALID===1 && r.DEC_ON===1 && r.O0_X0===0))
  assert.ok(rows.some(r=>r.O_C===1 && r.VALID===0 && r.CLR===1 && r.CARRY_ON===0))
})
