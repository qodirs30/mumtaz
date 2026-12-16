const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');

test('a local selection is restored at startup, with safe defaults', async () => {
  const { saveTheme, startupScript } = await import('../src/lib/theme.mjs');
  const entries = new Map();
  const storage = { setItem: (k,v) => entries.set(k,v), getItem: k => entries.get(k) };
  function reload(localStorage) {
    const document = { documentElement: { dataset: {} } };
    vm.runInNewContext(startupScript, { document, localStorage });
    return document.documentElement.dataset.theme;
  }
  assert.equal(reload(storage), 'pink-sky');
  saveTheme('forest', storage);
  assert.equal(reload(storage), 'forest');
  saveTheme('gold', storage);
  assert.equal(reload(storage), 'gold');
  saveTheme('pink-sky', storage);
  assert.equal(reload(storage), 'pink-sky');
  assert.equal(reload({getItem: () => 'unknown'}), 'pink-sky');
  assert.equal(reload(undefined), 'pink-sky');
});
