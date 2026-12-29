import type { Redis as RedisType } from "ioredis";

const RELEASE_LOCK_SCRIPT = `
  if redis.call("GET", KEYS[1]) == ARGV[1] then
    return redis.call("DEL", KEYS[1])
  end
  return 0
`;

export class RedisPlayerIdGuard {
  private readonly locks = new Map<string, string>();

  constructor(private readonly redis: RedisType) {}

  public track(playerId: string, lockValue: string): void {
    this.locks.set(playerId, lockValue);
  }

  public async release(playerId: string): Promise<void> {
    const lockValue = this.locks.get(playerId);
    if (lockValue === undefined) {
      return;
    }

    await this.redis.eval(RELEASE_LOCK_SCRIPT, 1, `lock:user:${playerId}`, lockValue);
    if (this.locks.get(playerId) === lockValue) {
      this.locks.delete(playerId);
    }
  }

  public async dispose(): Promise<void> {
    await Promise.all([...this.locks.keys()].map((playerId) => this.release(playerId)));
  }
}
