const {test} = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(__dirname, '../src/lib/accounting/journal-engine.ts');
const compiled = ts.transpileModule(fs.readFileSync(file,'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS}});
const mod = {exports:{}};
require('node:vm').compileFunction(compiled.outputText, ['exports','module'])(mod.exports,mod);
const {validateJournal} = mod.exports;
for(const [label, lines, expected] of [
 ['posting seimbang',[{debit:100},{credit:100}],true],
 ['posting tidak seimbang',[{debit:100},{credit:99}],false],
 ['posting tanpa nilai',[{},{}],false],
 ['dua sisi dalam satu baris',[{debit:100,credit:100}],false],
 ['nominal negatif',[{debit:-1},{credit:-1}],false],
 ['nominal bukan angka',[{debit:NaN},{credit:0}],false],
 ['total di luar presisi integer',[{debit:Number.MAX_SAFE_INTEGER},{debit:2},{credit:Number.MAX_SAFE_INTEGER},{credit:1}],false]
]) test(label,()=>assert.equal(validateJournal(lines),expected));
