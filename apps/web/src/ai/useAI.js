import { useCallback, useEffect, useState } from 'react';
import { aiEngine } from './engine.js';
import { runTask as runRegisteredTask, TASK_REGISTRY } from './tasks.js';
import { runGuardedTask as dispatchGuardedTask } from './guardedTask.js';

// Child safety comes first, for every AI task and every tutor version:
//  - tutor_reply: crisis help / refusal is the answer itself (no model);
//  - any other task with learner text (corrections, writing, homework, hints): the model is skipped and the
//    rule-based fallback answers, so a dangerous text never reaches the model; the hit is reported in `safety`;
//  - whatever answers (model or fallback), its text goes through cleanModelText before the UI sees it.
export const runGuardedTask = (id, input, ctx = {}) => dispatchGuardedTask(id, input, ctx, { runRegisteredTask, TASK_REGISTRY });

export function useAI() {
  const [snapshot, setSnapshot] = useState(aiEngine.state);
  useEffect(() => aiEngine.subscribe(setSnapshot), []);
  const load = useCallback((modelId) => aiEngine.load(modelId), []);
  const enable = useCallback((modelId) => aiEngine.enable(modelId), []);
  const disable = useCallback(() => aiEngine.disable(), []);
  const selectModel = useCallback((modelId) => aiEngine.selectModel(modelId), []);
  const clearCache = useCallback(() => aiEngine.clearCache(), []);
  const runTask = useCallback((id, input, ctx = {}) => runGuardedTask(id, input, ctx), []);
  return {
    ...snapshot,
    model: aiEngine.selectedModel,
    ready: snapshot.status === 'ready',
    load,
    enable,
    disable,
    selectModel,
    clearCache,
    runTask,
  };
}
