import { cleanModelText } from '../../ai/childSafety.js';

/** Buffer untrusted model tokens and render only one cleaned final answer. */
export function createSafeAssistantStream(onDisplay, locale = 'ru') {
  let buffered = '';
  let finished = false;
  let finalValue;

  return {
    onToken(token) {
      if (!finished && typeof token === 'string') buffered += token;
    },
    finish(finalText) {
      if (finished) return finalValue;
      finished = true;
      const candidate = typeof finalText === 'string' && finalText.length ? finalText : buffered;
      finalValue = cleanModelText(candidate, locale);
      onDisplay(finalValue);
      return finalValue;
    },
  };
}
