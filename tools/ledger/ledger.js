import { consensus, isFalse, or } from '@radiann-kswg/trit-logic';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

export function confirm({ ItemState, FakeCaution }) {
  const cleared = isFalse(FakeCaution);
  switch (ItemState) {
    case 'unreceived': return false;
    case 'photo':
    case 'owner': return cleared ? true : null;
    case 'received':
    case null: return null;
    default: throw new TypeError('ItemState が未設定または不正です');
  }
}

export function summarize(checks) {
  if (!checks.length) return { FakeCaution: null, isConfirmated: null };
  return {
    FakeCaution: checks.map(c => c.FakeCaution).reduce(or, false),
    isConfirmated: checks.map(confirm).reduce(consensus),
  };
}

function updateItem(item) {
  if (Object.hasOwn(item, 'isConfirmated')) isFalse(item.isConfirmated);
  item.isConfirmated = confirm(item);
}

export function updateHistory(rows, catalog = new Map()) {
  for (const row of rows) {
    // null は QUIP 等のみ。外形未確認のキー省略と区別する。
    if (Object.hasOwn(row, 'isDIP')) isFalse(row.isDIP);
    const part = catalog.get(row.PartNumber);
    if (part) {
      if (Object.hasOwn(part, 'isDIP')) {
        isFalse(part.isDIP);
        row.isDIP = part.isDIP;
      } else {
        delete row.isDIP;
      }
    }
    const mpns = ['CMOS', 'TTL', 'Other'].flatMap(k => {
      const names = row['GottenItemsMN_' + k];
      if (!Array.isArray(names) || names.some(p => typeof p !== 'string' || !p.trim())) {
        throw new TypeError(row.PartNumber + ' の実型番配列が不正です');
      }
      return names;
    });
    const checks = row.GottenItemsCheck;
    if (!checks || typeof checks !== 'object' || Array.isArray(checks) || new Set(mpns).size !== mpns.length ||
        Object.keys(checks).length !== mpns.length || mpns.some(p => !Object.hasOwn(checks, p))) {
      throw new Error(row.PartNumber + ' の実型番と GottenItemsCheck が一致しません');
    }
    for (const key of ['FakeCaution', 'isConfirmated']) {
      if (Object.hasOwn(row, key)) isFalse(row[key]);
    }
    const items = Object.values(checks);
    items.forEach(updateItem);
    Object.assign(row, summarize(items));
  }
}

export function updateOrders({ Orders }) {
  for (const order of Orders) {
    for (const item of order.Items) {
      if ((order.DeliveredDateJST && item.ItemState === 'unreceived') ||
          (order.Status === '注文受付・未発送' && item.ItemState !== 'unreceived')) {
        throw new Error(item.OrderedMPN + ' の受領状態と注文記録が矛盾しています');
      }
      updateItem(item);
    }
  }
}

function prepare(kind, update) {
  const file = new URL('../../getstarting/7400_series_ic_collection_' + kind + '_history.json', import.meta.url);
  const original = readFileSync(file, 'utf8');
  const data = JSON.parse(original);
  update(data);
  const changed = !isDeepStrictEqual(data, JSON.parse(original));
  console.log(kind, changed ? '要更新' : '整合');
  return { file, original, data, changed };
}

if (import.meta.main === undefined) throw new Error('Node.js 24.2 以降が必要です');
if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 1 || args[0] !== '--apply')) throw new Error('引数は --apply のみ指定できます');
  const master = new URL('../../overview/7400_series_ic_overview.json', import.meta.url);
  const catalog = new Map(JSON.parse(readFileSync(master, 'utf8')).map(row => [row.PartNumber, row]));
  const files = [prepare('acquisition', rows => updateHistory(rows, catalog)), prepare('order', updateOrders)];
  for (const { file, original, data, changed } of files) {
    if (!changed) continue;
    if (!args.length) {
      process.exitCode = 1;
      continue;
    }
    const tmp = new URL(file.href + '.tmp');
    const newline = original.includes('\r\n') ? '\r\n' : '\n';
    if (original !== readFileSync(file, 'utf8')) throw new Error('読み込み後に台帳が変更されました');
    writeFileSync(tmp, (JSON.stringify(data, null, 2) + '\n').replaceAll('\n', newline), { flag: 'wx' });
    renameSync(tmp, file);
    console.log('更新完了', file.pathname.split('/').pop());
  }
}
