import type { Client } from "colyseus";

/**
 * Virtual Client giả lập cho Bot AI trên Backend để tái sử dụng toàn bộ
 * Player, StateMachine, CommandRegistery, DamageApplier và CombatExecutor.
 */
export class BotClient {
  public readonly isBot = true;
  public userData: Record<string, any> = {};

  constructor(public readonly sessionId: string) {}

  public send(_type: string | number, _message?: any): void {
    // Bot không có kết nối WebSocket thật
  }

  public asClient(): Client {
    return this as unknown as Client;
  }
}
