const {test} = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const source = require('node:fs').readFileSync(require.resolve('../src/app/app/[workspaceSlug]/kasir/riwayat/journal.ts'),'utf8');
const compiled = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS}});
const model = {}; new Function('exports', compiled.outputText)(model);
const {journalRevenue} = model;
const line = (category, debit, credit) => ({account_id:'a', coa_accounts:{category}, debit, credit});
test('journal turnover excludes inventory, tender and cost postings', () => {
  assert.equal(journalRevenue([line('asset',9000,0), line('revenue',0,9000), line('expense',3000,0), line('asset',0,3000)]),9000);
});
test('unclassified or missing revenue does not become a zero sale', () => {
  for (const lines of [[], [line('asset',100,0)], [line('revenue',0,100), line(null,10,0)]]) assert.equal(journalRevenue(lines),null);
});
