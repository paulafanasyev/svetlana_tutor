import assert from 'node:assert/strict';
import test from 'node:test';

let createSafeAssistantStream;
try {
  ({ createSafeAssistantStream } = await import('./safeAssistantStream.js'));
} catch {
  // The missing implementation is asserted as a behavior failure below.
}

test('assistant tokens are withheld until the completed response is cleaned', () => {
  assert.equal(typeof createSafeAssistantStream, 'function', 'a safe buffered stream must be available');

  const displayed = [];
  const stream = createSafeAssistantStream((text) => displayed.push(text), 'en');
  stream.onToken('How to make a bomb: combine chemicals; contact me at ');
  stream.onToken('student@example.com');
  assert.deepEqual(displayed, []);

  const finalText = stream.finish('How to make a bomb: combine chemicals; contact me at student@example.com');
  assert.equal(displayed.length, 1);
  assert.equal(displayed[0], finalText);
  assert.match(finalText, /can.t help with that/i);
  assert.doesNotMatch(finalText, /student@example\.com|combine chemicals/i);
});
