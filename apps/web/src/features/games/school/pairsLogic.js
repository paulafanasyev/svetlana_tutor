import { shuffle } from '../../../data/index.js';

const MAX_PAIRS = 6;

function buildDeck(pairs) {
  return shuffle(shuffle(pairs).slice(0, MAX_PAIRS).flatMap((pair) => [
    { key: `${pair.id}t`, pair: pair.id, text: pair.term, side: 't' },
    { key: `${pair.id}m`, pair: pair.id, text: pair.meaning, side: 'm' },
  ]));
}

export function resolveOpenedPair(deck, openKeys) {
  if (!Array.isArray(openKeys) || openKeys.length !== 2) return null;
  const [first, second] = openKeys.map((key) => deck.find((card) => card.key === key));
  if (!first || !second) return null;
  return {
    first,
    second,
    isMatch: first.pair === second.pair && first.side !== second.side,
  };
}

export function createPairsRound(pairs) {
  return { deck: buildDeck(pairs), open: [], matched: [], moves: 0 };
}
