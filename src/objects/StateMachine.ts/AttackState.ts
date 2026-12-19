import { Context, State, StateMachine } from "./StateMachine.js";

/**
 * Trạng thái đang tấn công: nhân vật đứng yên hoàn toàn trong suốt thời gian ra đòn
 * để hitbox luôn khớp chính xác ngay trước mặt nhân vật cho mọi người chơi.
 */
export class AttackState extends State {
  public static readonly instance = new AttackState(2);

  public handleTransition(_context: Context, _stateMachine: StateMachine): void {
    // Khóa di chuyển/chạy/dash trong lúc ra đòn
  }

  public Update(context: Context, stateMachine: StateMachine, delta: number): void {
    context.timer -= delta;
    if (context.timer <= 0) {
      stateMachine.exitState();
    }
  }

  public Enter(context: Context, _stateMachine: StateMachine): void {
    context.timer = context.attackLockDuration > 0 ? context.attackLockDuration : 0.3;
    context.playerdata.playerstate.actionState = "attack";
    context.playerdata.client.send("state_entered:attack");
  }

  public Exit(context: Context, _stateMachine: StateMachine): void {
    context.playerdata.client.send("state_exited:attack");
  }
}
