const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function loadTs(relPath, mocks = {}) {
  const full = path.resolve(__dirname, '..', relPath);
  const src = fs.readFileSync(full, 'utf8');
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const mod = { exports: {} };
  const req = (id) => (id in mocks ? mocks[id] : require(id));
  new Function('require', 'module', 'exports', outputText)(req, mod, mod.exports);
  return mod.exports;
}

test('thermal receipt plain-text formatter is pure ASCII, properly spaced, and advances paper', () => {
  const { formatReceiptPlainText } = loadTs('src/app/app/[workspaceSlug]/kasir/receipt/formatReceipt.ts', {
    './model': { money: (n) => 'Rp ' + n.toLocaleString('id-ID') },
  });

  const out = formatReceiptPlainText(
    {
      id: 'c80e49a9-1234-4567-89ab-cdef01234567',
      at: '2026-12-17T04:45:00Z',
      lines: [{ name: 'Barang contoh', sku: 'A01', qty: 2, price: 100000 }],
      subtotal: 200000,
      discount: 20000,
      total: 180000,
      method: 'cash',
      received: 200000,
      store: {
        name: 'Toko Mumtaz',
        address: 'Bajingjowo, Sarang, Rembang',
        paper_mm: 58,
        logo_path: null,
        social_media: '@mumtaz_id\n08222 5566 147',
      },
    },
    true
  );

  // Pure ASCII only (no garbled CP437 middot or multiplication sign)
  assert.equal(/[^\x0a\x20-\x7e]/.test(out), false, 'Must be pure ASCII');
  assert.ok(out.includes('No  : #C80E49A9'), 'Short receipt number');
  assert.ok(out.includes('2 x Rp 100.000    Rp 200.000'), 'Properly spaced item line');
  assert.ok(out.includes('Subtotal          Rp 200.000'), 'Properly spaced subtotal');
  assert.ok(out.includes('Diskon            -Rp 20.000'), 'Properly spaced discount');
  assert.ok(out.includes('TOTAL             Rp 180.000'), 'Properly spaced total');
  assert.ok(out.includes('----------------------------'), 'ASCII dashed divider');
  assert.ok(out.includes('@mumtaz_id'), 'Social media included');
  assert.ok(out.endsWith('\n\n\n'), 'Trailing paper feed');
});
