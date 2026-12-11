const { test } = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadTs(relPath, customRequire) {
  const fullPath = path.join(__dirname, '..', relPath);
  const compiled = ts.transpileModule(fs.readFileSync(fullPath, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const mod = { exports: {} };
  const fn = vm.compileFunction(compiled.outputText, ['exports', 'require', 'module', '__filename', '__dirname']);
  fn(mod.exports, customRequire || require, mod, fullPath, path.dirname(fullPath));
  return mod.exports;
}

const geminiMod = loadTs('src/lib/ai/gemini.ts');
const parserSource = fs.readFileSync(path.join(__dirname, '..', 'src/lib/ai/parser.ts'), 'utf8');

test('resolveModelLadder uses free-tier defaults and filters invalid names', () => {
  assert.deepEqual(geminiMod.resolveModelLadder(undefined), [...geminiMod.DEFAULT_GEMINI_MODELS]);
  assert.deepEqual(geminiMod.resolveModelLadder(''), [...geminiMod.DEFAULT_GEMINI_MODELS]);
  assert.deepEqual(
    geminiMod.resolveModelLadder('gemini-3.8-flash, bad model!, gemini-3.5-flash-lite'),
    ['gemini-3.8-flash', 'gemini-3.5-flash-lite']
  );
});

test('runWithLadder falls back on 429/404 and aborts immediately on 401', async () => {
  const tried = [];
  const ok = await geminiMod.runWithLadder(['m1', 'm2', 'm3'], async (m) => {
    tried.push(m);
    if (m === 'm1') throw Object.assign(new Error('429 quota'), { status: 429 });
    if (m === 'm2') throw Object.assign(new Error('404 missing'), { status: 404 });
    return 'ok-from-m3';
  });
  assert.deepEqual(tried, ['m1', 'm2', 'm3']);
  assert.equal(ok.result, 'ok-from-m3');
  assert.equal(ok.model, 'm3');

  const aborted = [];
  await assert.rejects(
    geminiMod.runWithLadder(['m1', 'm2'], async (m) => {
      aborted.push(m);
      throw Object.assign(new Error('401 invalid key'), { status: 401 });
    }),
    /401/
  );
  assert.deepEqual(aborted, ['m1']);
});

test('Qodirs identity and business discussion prompt', () => {
  assert.match(parserSource, /Kamu adalah \*\*Qodirs\*\*/);
  assert.match(parserSource, /margin/i);
  assert.match(parserSource, /marketing/i);
});
