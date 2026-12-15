type RateState = {
  timestamps: number[];
  lockedUntil: number;
  strikes: number;
};

const store = new Map<string, RateState>();

export function checkRateLimit(
  key: string,
  maxRequests = 2,
  windowMs = 15 * 60 * 1000
): { limited: boolean; minutesLeft?: number } {
  const now = Date.now();
  const state = store.get(key) ?? { timestamps: [], lockedUntil: 0, strikes: 0 };

  if (now < state.lockedUntil) {
    const minutesLeft = Math.ceil((state.lockedUntil - now) / 60000);
    return { limited: true, minutesLeft };
  }

  state.timestamps = state.timestamps.filter((t) => now - t < windowMs);

  if (state.timestamps.length >= maxRequests) {
    state.strikes += 1;
    // TODO: If state.strikes >= 2, lock for 1 hour (60 * 60 * 1000); otherwise 15 minutes (15 * 60 * 1000)
    const lockMs = state.strikes >= 2 ? 60 * 60 * 1000 : 15 * 60 * 1000;
    state.lockedUntil = now + lockMs;
    state.timestamps = [];
    store.set(key, state);
    return { limited: true, minutesLeft: Math.ceil(lockMs / 60000) };
  }

  state.timestamps.push(now);
  store.set(key, state);
  return { limited: false };
}