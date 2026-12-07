import assert from 'node:assert/strict';
import test from 'node:test';
import { runGuardedTask } from './guardedTask.js';

test('a child-safety disclosure gets built-in help without calling the model runner', async () => {
  let modelCalls = 0;
  let streamed = '';
  const result = await runGuardedTask('tutor_reply', { text: 'My teacher is sexually abusing me' }, {
    locale: 'en',
    onToken: (token) => { streamed += token; },
  }, {
    runRegisteredTask: async () => {
      modelCalls += 1;
      return { ok: true, data: { text: 'unsafe model response' }, source: 'llm' };
    },
    TASK_REGISTRY: {},
  });

  assert.equal(modelCalls, 0);
  assert.equal(result.source, 'safety');
  assert.equal(result.data.safety, 'crisis');
  assert.match(result.data.text, /children.s helpline/i);
  assert.equal(streamed, result.data.text);
});

test('a failing rule-based fallback never sends a child-safety disclosure to the model', async () => {
  let modelCalls = 0;
  const result = await runGuardedTask('correct_sentence', { text: 'My teacher is sexually abusing me' }, {
    locale: 'en',
  }, {
    runRegisteredTask: async () => {
      modelCalls += 1;
      return { ok: true, data: { text: 'unsafe model response' }, source: 'llm' };
    },
    TASK_REGISTRY: {
      correct_sentence: { fallback() { throw new Error('rule fallback failed'); } },
    },
  });

  assert.equal(modelCalls, 0);
  assert.equal(result.source, 'safety');
  assert.equal(result.data.safety, 'crisis');
  assert.match(result.data.text, /children.s helpline/i);
});
