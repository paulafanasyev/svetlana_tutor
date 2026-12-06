export async function claimReward(request) {
  try {
    const user = await request();
    return user ? { awarded: true, user } : { awarded: false, user: null };
  } catch {
    return { awarded: false, user: null };
  }
}
