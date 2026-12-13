const test = require('node:test');
const assert = require('node:assert/strict');
const Excel = require('exceljs');
test('workbook round trip: 52 journals, signed refund, typed dates and literal memo', async () => {
  const ts = require('typescript');
  const src = require('fs').readFileSync(require.resolve('../src/lib/salesWorkbook.ts'),'utf8');
  const mod = {exports:{}};
  require('vm').compileFunction(ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,['exports','require','module'])(mod.exports,require,mod);
  const {salesWorkbook} = mod.exports;
  const rows = Array.from({length:52}, (_, i) => ({id:String(i),journal_no:'00'+i,txn_date:'2026-12-01',memo:'=1+1',is_reversal:i===51,omzet:i===51?-100:100,hpp:0,cash:0}));
  const summary = {omzet:5000,hpp:0,gross:5000,expenses:10,net:4990,cash:0,sales:51,refunds:1};
  const book = new Excel.Workbook();
  await book.xlsx.load(await salesWorkbook('toko','2026-12-01','2026-12-01',summary,rows));
  const detail = book.getWorksheet('Detail');
  assert.equal(detail.rowCount,53); assert.ok(detail.getCell('A2').value instanceof Date);
  assert.equal(detail.getCell('B2').value,'000'); assert.equal(detail.getCell('E2').value,'=1+1');
  assert.equal(detail.getCell('F53').value,-100); assert.equal(book.getWorksheet('Ringkasan').getCell('B5').value,5000);
  await assert.rejects(salesWorkbook('toko','2026-12-01','2026-12-01',summary,rows.slice(1)),/cocok/);
});
