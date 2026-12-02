import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { validateJournal } from '../src/lib/accounting/journal-engine';
import { calculateTaxExclusive as exclusive, calculateTaxInclusive as inclusive } from '../src/lib/accounting/tax-calculator';
import { calculateCOGS as cogs, calculateNewAvgCost as average } from '../src/lib/accounting/inventory-costing';

const max = Number.MAX_SAFE_INTEGER;

test('journal accepts only exact, one-sided postings with safe totals', () => {
  assert.ok(validateJournal([{ debit: 3 }, { credit: 2 }, { credit: 1 }]));
  for (const value of [0, -1, 0.1, NaN, Infinity, max + 1, '5', null]) {
    assert.equal(validateJournal([{ debit: value as number }, { credit: value as number }]), false);
  }
  assert.equal(validateJournal([{ debit: 1, credit: 1 }]), false);
  assert.equal(validateJournal([{ debit: 2 }, { credit: 1 }]), false);
  assert.equal(validateJournal([{ debit: max }, { debit: 2 }, { credit: max }, { credit: 1 }]), false);
  assert.equal(validateJournal([null]), false);
});

test('exclusive rounds half up; inclusive assigns the remainder to tax', () => {
  assert.deepEqual(exclusive(500, 4.1), { dpp: 500, tax_amount: 21, total: 521 });
  assert.deepEqual(inclusive(111, 11), { dpp: 100, tax_amount: 11, total: 111 });
  assert.deepEqual(inclusive(1, 100), { dpp: 1, tax_amount: 0, total: 1 });
  assert.deepEqual(exclusive(max, 0), { dpp: max, tax_amount: 0, total: max });
});

test('tax rejects invalid inputs and unsafe totals', () => {
  for (const fn of [inclusive, exclusive]) {
    for (const n of [-1, 1.5, NaN, Infinity, max + 1]) assert.throws(() => fn(n, 11));
    for (const rate of [-1, NaN, Infinity, 101]) assert.throws(() => fn(1, rate));
  }
  assert.throws(() => exclusive(max, 11));
});

test('costs round once, including fractional stock and large valuations', () => {
  assert.equal(average({ current_qty: 1, avg_cost: 100 }, 1, 101), 101);
  assert.equal(average({ current_qty: 10, avg_cost: max }, 10, max), max);
  assert.equal(cogs({ current_qty: 1, avg_cost: 50 }, 0.29), 15);
});

test('costs reject invalid stock, empty receipts and unsafe results', () => {
  const stock = { current_qty: 2, avg_cost: max };
  assert.throws(() => cogs(stock, 2));
  assert.throws(() => average(stock, 0, 10));
  assert.throws(() => average(stock, 1, 0.5));
  for (const qty of [-1, NaN, Infinity, max + 1]) {
    assert.throws(() => average(stock, qty, 1));
    assert.throws(() => cogs(stock, qty));
    assert.throws(() => cogs({ ...stock, current_qty: qty }, 0));
  }
});
