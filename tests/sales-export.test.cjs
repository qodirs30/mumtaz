const test = require('node:test');
const assert = require('node:assert/strict');
const Excel = require('exceljs');

test('workbook round trip: styled 3-sheet workbook, signed refund, customer name, expenses, and typed dates', async () => {
  const ts = require('typescript');
  const src = require('fs').readFileSync(require.resolve('../src/lib/salesWorkbook.ts'), 'utf8');
  const mod = { exports: {} };
  require('vm').compileFunction(
    ts.transpileModule(src, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
    }).outputText,
    ['exports', 'require', 'module']
  )(mod.exports, require, mod);
  const { salesWorkbook } = mod.exports;

  const rows = Array.from({ length: 52 }, (_, i) => ({
    id: String(i),
    journal_no: '00' + i,
    txn_date: '2026-12-01',
    memo: '=1+1',
    customer_name: i === 0 ? 'Budi Santoso' : null,
    is_reversal: i === 51,
    omzet: i === 51 ? -100 : 100,
    hpp: 0,
    cash: 0,
  }));
  const summary = { omzet: 5000, hpp: 0, gross: 5000, expenses: 10, net: 4990, cash: 0, sales: 51, refunds: 1 };
  const expenses = [
    { id: 'e1', txn_date: '2026-12-05', source_type: 'expense', memo: 'Listrik toko', amount: 10 },
    { id: 'e2', txn_date: '2026-12-06', source_type: 'non_operating', memo: 'Beli bensin', amount: 25000 },
  ];

  const book = new Excel.Workbook();
  await book.xlsx.load(await salesWorkbook('toko', '2026-12-01', '2026-12-01', summary, rows, expenses));

  const ringkasan = book.getWorksheet('Ringkasan');
  const detail = book.getWorksheet('Detail');
  const pengeluaran = book.getWorksheet('Pengeluaran');

  assert.equal(ringkasan.getCell('B5').value, 5000);
  assert.ok(String(ringkasan.getCell('B5').numFmt).includes('Rp'));
  assert.equal(ringkasan.getCell('B11').value, 25000);

  assert.equal(detail.rowCount, 57);
  assert.ok(detail.getCell('A5').value instanceof Date);
  assert.equal(detail.getCell('B5').value, 'Budi Santoso');
  assert.equal(detail.getCell('C5').value, '000');
  assert.equal(detail.getCell('F5').value, '=1+1');
  assert.equal(detail.getCell('G56').value, -100);

  assert.equal(pengeluaran.rowCount, 7);
  assert.equal(pengeluaran.getCell('C5').value, 'Listrik toko');
  assert.equal(pengeluaran.getCell('D6').value, 25000);

  await assert.rejects(salesWorkbook('toko', '2026-12-01', '2026-12-01', summary, rows.slice(1)), /cocok/);
});
