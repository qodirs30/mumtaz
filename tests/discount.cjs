const { test } = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const source = fs.readFileSync(require.resolve('../src/lib/accounting/discount.ts'), 'utf8');
const compiled = ts.transpileModule(source, {compilerOptions: {module: ts.ModuleKind.CommonJS}});
const api = {};
require('node:vm').compileFunction(compiled.outputText, ['exports'])(api);
const { quoteDiscount, cartSubtotal } = api;
test('subtotal uses catalog cents before subtracting nominal discount', () => {
  const subtotal = cartSubtotal([{qty: 3, product: {sell_price: 10.25}}, {qty: 2, product: {sell_price: 1.10}}]);
  assert.equal(subtotal, 32.95);
  assert.deepEqual(quoteDiscount(subtotal, '2'), {discount: 2, total: 30.95});
});
test('diskon nominal dihitung dalam rupiah', () => {
  assert.deepEqual(quoteDiscount(30000, '5000'), { discount: 5000, total: 25000 });
  assert.deepEqual(quoteDiscount(30000, ''), { discount: 0, total: 30000 });
});
test('tolak diskon ambigu, pecahan, negatif, penuh, dan di luar presisi', () => {
  for (const raw of ['1.5', '-2', '2e2', '20', '21', ' 1', '9007199254740992']) assert.equal(quoteDiscount(20, raw), null);
});
