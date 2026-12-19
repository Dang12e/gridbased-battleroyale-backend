import { ActionFlag, hasAction } from "../../rooms/schema/PlayerInput.js";
import { speedModifier, StaminaSettings } from "../../rooms/schema/PlayerState.js";
import { Context, State, StateMachine } from "./StateMachine.js";
import { DashState } from "./DashState.js";
import { IdleState } from "./IdleState.js";
import { MoveState } from "./MoveState.js";
import { UsteItemState } from "./UseItemState.js";

export class Run extends State {
  public static readonly instance = new Run(1);

  public handleTransition(context: Context, stateMachine: StateMachine): void {
    const input = context.input;
    if (!input) {
      stateMachine.changeState(IdleState.instance);
      return;
    }

    const actions = input.actions;
    const isMoving = input.moveX !== 0 || input.moveY !== 0;

    if (context.playerdata.playerstate.stamina <= 0) {
      stateMachine.changeState(isMoving ? MoveState.instance : IdleState.instance);
    } else if (hasAction(actions, ActionFlag.USE_ITEM)) {
      stateMachine.changeState(UsteItemState.instance);
    } else if (
      hasAction(actions, ActionFlag.ROLL) &&
      context.playerdata.hasStamina(StaminaSettings.rollCost)
    ) {
      stateMachine.changeState(DashState.instance);
    } else if (!isMoving) {
      stateMachine.changeState(IdleState.instance);
    } else if (!hasAction(actions, ActionFlag.RUN)) {
      stateMachine.changeState(MoveState.instance);
    }
  }

  public Update(context: Context, stateMachine: StateMachine, delta: number): void {
    const input = context.input;
    if (!input || (input.moveX === 0 && input.moveY === 0)) {
      stateMachine.exitState();
      return;
    }

    const playerData = context.playerdata;
    playerData.drainStamina(StaminaSettings.runDrainPerSecond, delta);

    const speed = playerData.getMoveSpeed(speedModifier.run);
    playerData.moveByDirection(context.blackBoard, input.moveX, input.moveY, speed, delta);

    if (playerData.playerstate.stamina <= 0) {
      stateMachine.changeState(MoveState.instance);
    }
  }

  public Enter(context: Context, _stateMachine: StateMachine): void {
    context.playerdata.playerstate.actionState = "run";
    context.playerdata.client.send("state_entered:run");
  }

  public Exit(context: Context, _stateMachine: StateMachine): void {
    context.playerdata.client.send("state_exited:run");
  }
}
