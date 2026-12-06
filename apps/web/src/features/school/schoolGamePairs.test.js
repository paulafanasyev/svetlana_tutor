import assert from 'node:assert/strict';
import test from 'node:test';

let createPairsRound;
let resolveOpenedPair;
try {
  ({ createPairsRound, resolveOpenedPair } = await import('../games/school/pairsLogic.js'));
} catch {
  // Keep the expected RED as a behavior assertion while the helper is absent.
}

test('resolves the two opened cards without leaking assignments into module scope', () => {
  assert.equal(typeof resolveOpenedPair, 'function', 'opened-pair evaluation must be available');
  const deck = [
    { key: 'matht', pair: 'math', side: 't', text: 'sum' },
    { key: 'mathm', pair: 'math', side: 'm', text: 'addition' },
    { key: 'scit', pair: 'science', side: 't', text: 'cell' },
  ];

  const matched = resolveOpenedPair(deck, ['matht', 'mathm']);
  const missed = resolveOpenedPair(deck, ['matht', 'scit']);

  assert.equal(matched.isMatch, true);
  assert.equal(matched.first.key, 'matht');
  assert.equal(matched.second.key, 'mathm');
  assert.equal(missed.isMatch, false);
  assert.equal(resolveOpenedPair(deck, ['matht', 'missing']), null);
});

test('creates a clean pairs round state for the restart action', () => {
  assert.equal(typeof createPairsRound, 'function', 'a fresh pairs round state must be available');
  const round = createPairsRound([
    { id: 'a', term: 'one', meaning: 'один' },
    { id: 'b', term: 'two', meaning: 'два' },
  ]);

  assert.equal(round.deck.length, 4);
  assert.deepEqual(round.open, []);
  assert.deepEqual(round.matched, []);
  assert.equal(round.moves, 0);
});
