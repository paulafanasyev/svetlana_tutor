import { checkChildSafety, learnerText, GUARDED_TASKS, cleanModelText } from './childSafety.js';

function cleanData(value, locale, depth = 0) {
  if (typeof value === 'string') return cleanModelText(value, locale);
  if (depth > 3 || value == null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((item) => cleanData(item, locale, depth + 1));
  const out = {};
  for (const [key, item] of Object.entries(value)) out[key] = cleanData(item, locale, depth + 1);
  return out;
}

const cleanResult = (result, locale) => (
  result && result.data != null && result.source !== 'safety'
    ? { ...result, data: cleanData(result.data, locale) }
    : result
);

/** Safety gate kept independent from model/task registry so its no-model path is directly testable. */
export function runGuardedTask(id, input, ctx = {}, { runRegisteredTask, TASK_REGISTRY } = {}) {
  const hit = checkChildSafety(learnerText(input), ctx.locale);
  if (hit) {
    if (GUARDED_TASKS.includes(id)) {
      try { if (typeof ctx.onToken === 'function') ctx.onToken(hit.text); } catch { /* noop */ }
      return Promise.resolve({ ok: true, data: { text: hit.text, safety: hit.kind }, source: 'safety' });
    }
    const safeResult = { ok: true, data: { text: hit.text, safety: hit.kind }, source: 'safety' };
    const task = TASK_REGISTRY?.[id];
    if (task && typeof task.fallback === 'function') {
      try {
        return Promise.resolve(task.fallback(input, ctx))
          .then((data) => ({ ok: true, data, source: 'fallback', safety: hit.kind }))
          .catch(() => safeResult);
      } catch { /* use built-in safety response */ }
    }
    return Promise.resolve(safeResult);
  }
  return Promise.resolve(runRegisteredTask(id, input, ctx)).then((result) => cleanResult(result, ctx.locale));
}
