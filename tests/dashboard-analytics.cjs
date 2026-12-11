const { test } = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadTs(relPath) {
  const fullPath = path.join(__dirname, '..', relPath);
  const compiled = ts.transpileModule(fs.readFileSync(fullPath, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const mod = { exports: {} };
  const fn = vm.compileFunction(compiled.outputText, ['exports', 'require', 'module', '__filename', '__dirname']);
  fn(mod.exports, require, mod, fullPath, path.dirname(fullPath));
  return mod.exports;
}

const { buildDashboardStats } = loadTs('src/lib/analytics/dashboard.ts');

test('buildDashboardStats computes KPIs, best/slowest day & month, and top/slow products', () => {
  const stats = buildDashboardStats({
    from: '2026-11-01',
    to: '2026-12-02',
    accounts: [
      { id: 'rev', category: 'revenue', is_cash_bank: false },
      { id: 'cogs', category: 'expense', is_cash_bank: false },
    ],
    journals: [
      {
        id: 'j1',
        txn_date: '2026-11-10',
        journal_lines: [
          { account_id: 'rev', debit: 0, credit: 50000 },
          { account_id: 'cogs', debit: 30000, credit: 0 },
        ],
      },
      {
        id: 'j2',
        txn_date: '2026-12-01',
        journal_lines: [
          { account_id: 'rev', debit: 0, credit: 150000 },
          { account_id: 'cogs', debit: 90000, credit: 0 },
        ],
      },
    ],
    movements: [
      { item_id: 'p1', qty_delta: -5, ref_id: 'j1' },
      { item_id: 'p1', qty_delta: -10, ref_id: 'j2' },
      { item_id: 'p2', qty_delta: -1, ref_id: 'j2' },
    ],
    catalog: [
      { id: 'p1', name: 'Kopi Susu', sku: 'KOP-1', sell_price: 10000, stock: 20, is_active: true },
      { id: 'p2', name: 'Teh Tarik', sku: 'TEH-1', sell_price: 15000, stock: 12, is_active: true },
      { id: 'p3', name: 'Roti Bakar', sku: 'ROT-1', sell_price: 20000, stock: 8, is_active: true },
    ],
  });

  assert.equal(stats.omzet, 200000);
  assert.equal(stats.hpp, 120000);
  assert.equal(stats.grossProfit, 80000);
  assert.equal(stats.txnCount, 2);
  assert.equal(stats.bestDay.date, '2026-12-01');
  assert.equal(stats.slowestDay.date, '2026-11-10');
  assert.equal(stats.bestMonth.key, '2026-12');
  assert.equal(stats.slowestMonth.key, '2026-11');
  assert.equal(stats.topProducts[0].id, 'p1');
  assert.equal(stats.topProducts[0].qtySold, 15);
  assert.equal(stats.slowProducts[0].id, 'p3');
  assert.equal(stats.slowProducts[0].qtySold, 0);
});

test('buildDashboardStats handles empty workspace honestly without NaN', () => {
  const stats = buildDashboardStats({
    from: '2026-12-01',
    to: '2026-12-07',
    accounts: [],
    journals: [],
    movements: [],
    catalog: [],
  });
  assert.equal(stats.omzet, 0);
  assert.equal(stats.txnCount, 0);
  assert.equal(stats.marginLabel, '-');
  assert.equal(stats.bestDay, null);
  assert.equal(stats.daily.length, 7);
});
