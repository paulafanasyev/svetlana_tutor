import assert from 'node:assert/strict';
import test from 'node:test';

let claimRewardOnce;
try {
  ({ claimRewardOnce } = await import('../games/school/rewardOnce.js'));
} catch {
  // The implementation is intentionally absent in the RED phase; the assertion below
  // reports the missing behavior as an assertion failure rather than an import error.
}

test('a game completion can claim one reward across dependency changes, then reset for another game', () => {
  assert.equal(typeof claimRewardOnce, 'function', 'a once-per-completion gate must be available');

  const completion = { current: false };
  let awards = 0;
  assert.equal(claimRewardOnce(completion, () => { awards += 1; }), true);
  assert.equal(claimRewardOnce(completion, () => { awards += 1; }), false);
  assert.equal(claimRewardOnce(completion, () => { awards += 1; }), false);
  assert.equal(awards, 1);

  completion.current = false;
  assert.equal(claimRewardOnce(completion, () => { awards += 1; }), true);
  assert.equal(awards, 2);
});
