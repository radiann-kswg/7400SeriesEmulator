import assert from 'node:assert/strict';
import test from 'node:test';
import { confirm, summarize, updateHistory, updateOrders } from './ledger.js';

const item = (ItemState, FakeCaution) => ({ ItemState, FakeCaution });

test('isDIP は汎用型番ごとに同期し、null・省略・マスター外の行を区別する', () => {
  const row = { PartNumber: '74x00', GottenItemsMN_CMOS: [], GottenItemsMN_TTL: [],
    GottenItemsMN_Other: [], GottenItemsCheck: {} };
  const part = {};
  const catalog = new Map([[row.PartNumber, part]]);
  for (const value of [true, false, null]) {
    part.isDIP = value;
    updateHistory([row], catalog);
    assert.equal(row.isDIP, value);
  }
  updateHistory([row], new Map());
  assert.equal(row.isDIP, null);
  delete part.isDIP;
  updateHistory([row], catalog);
  assert.equal(Object.hasOwn(row, 'isDIP'), false);
  for (const value of [0, 1, 'false', 'null']) {
    part.isDIP = value;
    assert.throws(() => updateHistory([row], catalog));
    assert.throws(() => updateHistory([{ ...row, isDIP: value }]));
  }
});

test('注意ありと未判定は特定済みにならない。未受領だけが false', () => {
  for (const state of ['photo', 'owner', 'received', 'unreceived', null]) {
    for (const caution of [true, null, false]) {
      const expected = state === 'unreceived' ? false
        : (state === 'photo' || state === 'owner') && caution === false ? true : null;
      assert.equal(confirm(item(state, caution)), expected);
    }
  }
  for (const bad of ['false', 0, 1, undefined]) assert.throws(() => confirm(item('unreceived', bad)));
  assert.throws(() => confirm(item('unknown', false)));
});

test('注意は OR、確認は全件の一致。空集合と混在は未確定', () => {
  const yes = item('photo', false), pending = item('received', null);
  const no = item('unreceived', null), warn = item('owner', true);
  for (const [items, FakeCaution, isConfirmated] of [
    [[], null, null], [[yes, yes], false, true], [[yes, pending], null, null],
    [[yes, no, yes], null, null], [[no, no], null, false], [[warn, pending, yes], true, null],
  ]) assert.deepEqual(summarize(items), { FakeCaution, isConfirmated });
});

test('未着の再注文は入手済みの同型番に影響しない。実型番の不一致は拒否', () => {
  const row = { PartNumber: '74x00', GottenItemsMN_CMOS: ['A'], GottenItemsMN_TTL: [],
    GottenItemsMN_Other: [], GottenItemsCheck: { A: item('owner', false) } };
  const line = { OrderedMPN: 'A', ...item('unreceived', null) };
  const order = { Status: '注文受付・未発送', Items: [line] };
  updateHistory([row]);
  updateOrders({ Orders: [order] });
  assert.equal(row.GottenItemsCheck.A.isConfirmated, true);
  assert.equal(row.isConfirmated, true);
  assert.equal(line.isConfirmated, false);
  assert.equal(row.FakeCaution, false);
  row.GottenItemsMN_CMOS.push('B');
  assert.throws(() => updateHistory([row]));
  order.DeliveredDateJST = '2026-12-14';
  assert.throws(() => updateOrders({ Orders: [order] }));
});
