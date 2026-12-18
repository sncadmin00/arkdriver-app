// Re-send the push token only when the account or the token changed (API docs:
// "call after every permission grant / token change"), not on every app start.
export function shouldSend(cached: string | null, userId: string, token: string): boolean {
  return cached !== `${userId}:${token}`;
}
