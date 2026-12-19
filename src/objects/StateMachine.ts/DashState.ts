import { speedModifier, StaminaSettings } from "../../rooms/schema/PlayerState.js";
import { Context, State, StateMachine } from "./StateMachine.js";

export class DashState extends State {
  public static readonly instance = new DashState(1);
  private readonly dashTime = 0.25;

  public handleTransition(_context: Context, _stateMachine: StateMachine): void {}

  public Update(context: Context, stateMachine: StateMachine, delta: number): void {
    const playerdata = context.playerdata;
    const speed = playerdata.getMoveSpeed(speedModifier.dash);
    playerdata.moveByDirection(
      context.blackBoard,
      context.dashDir.x,
      context.dashDir.y,
      speed,
      delta
    );

    context.timer -= delta;
    if (context.timer <= 0) {
      stateMachine.exitState();
    }
  }

  public Enter(context: Context, _stateMachine: StateMachine): void {
    const playerdata = context.playerdata;
    playerdata.consumeStamina(StaminaSettings.rollCost);

    const input = context.input;
    if (input && (input.moveX !== 0 || input.moveY !== 0)) {
      context.dashDir = { x: input.moveX, y: input.moveY };
    } else {
      context.dashDir = { ...playerdata.lastMoveDir };
    }

    playerdata.playerstate.actionState = "dash";
    playerdata.client.send("state_entered:dash");
    context.timer = this.dashTime;
  }

  public Exit(context: Context, _stateMachine: StateMachine): void {
    context.playerdata.client.send("state_exited:dash");
  }
}
