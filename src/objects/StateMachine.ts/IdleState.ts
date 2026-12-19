import { ActionFlag, hasAction } from "../../rooms/schema/PlayerInput.js";
import { DashState } from "./DashState.js";
import { MoveState } from "./MoveState.js";
import { Run } from "./Run.js";
import { Context, State, StateMachine } from "./StateMachine.js";
import { UsteItemState } from "./UseItemState.js";
import { StaminaSettings } from "../../rooms/schema/PlayerState.js";

export class IdleState extends State {
  public static readonly instance = new IdleState(0);

  public handleTransition(context: Context, stateMachine: StateMachine): void {
    const input = context.input;
    if (!input) return;

    const actions = input.actions;
    const isMoving = input.moveX !== 0 || input.moveY !== 0;

    if (hasAction(actions, ActionFlag.USE_ITEM)) {
      stateMachine.changeState(UsteItemState.instance);
    } else if (
      hasAction(actions, ActionFlag.ROLL) &&
      context.playerdata.hasStamina(StaminaSettings.rollCost)
    ) {
      stateMachine.changeState(DashState.instance);
    } else if (
      isMoving &&
      hasAction(actions, ActionFlag.RUN) &&
      context.playerdata.playerstate.stamina > 0
    ) {
      stateMachine.changeState(Run.instance);
    } else if (isMoving || hasAction(actions, ActionFlag.WALK)) {
      if (isMoving) {
        stateMachine.changeState(MoveState.instance);
      }
    }
  }

  public Update(context: Context, _stateMachine: StateMachine, delta: number): void {
    context.playerdata.recoverStamina(StaminaSettings.idleRecoveryPerSecond, delta);
  }

  public Enter(context: Context, _stateMachine: StateMachine): void {
    context.playerdata.playerstate.actionState = "idle";
    context.playerdata.client.send("state_entered:idle");
  }

  public Exit(_context: Context, _stateMachine: StateMachine): void {}
}
