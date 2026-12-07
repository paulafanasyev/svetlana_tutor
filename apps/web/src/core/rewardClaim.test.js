import assert from 'node:assert/strict';
import test from 'node:test';
import { claimReward } from './rewardClaim.js';

test('claimReward reports success only when the backend returns a user', async () => {
  const user = { id: 'u1', xp: 12, coins: 4 };
  assert.deepEqual(await claimReward(async () => user), { awarded: true, user });
});

test('claimReward converts a denied or empty backend response into unavailable status', async () => {
  assert.deepEqual(await claimReward(async () => { throw new Error('unverified'); }), { awarded: false, user: null });
  assert.deepEqual(await claimReward(async () => null), { awarded: false, user: null });
});
