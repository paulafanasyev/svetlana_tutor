// React effects may re-run after unrelated state changes or StrictMode checks.
// Claim synchronously before invoking the asynchronous reward operation.
export function claimRewardOnce(ref, claim) {
  if (ref.current) return false;
  ref.current = true;
  claim();
  return true;
}
