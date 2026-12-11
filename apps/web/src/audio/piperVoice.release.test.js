import { test } from 'node:test';
import assert from 'node:assert/strict';

test('Piper is disabled in a browser-capable build unless development explicitly opts in', async () => {
  const previousWindow = globalThis.window;
  globalThis.window = {
    isSecureContext: true,
    WebAssembly: {},
    Worker: function Worker() {},
    navigator: { storage: { getDirectory: async () => ({}) } },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  };

  try {
    const { piperEnabled } = await import('./piperVoice.js?release-policy-test');
    assert.equal(piperEnabled(), false);
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});
