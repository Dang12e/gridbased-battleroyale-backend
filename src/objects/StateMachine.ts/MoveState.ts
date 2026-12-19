import { Context, State, StateMachine } from "./StateMachine.js";
import { ActionFlag, hasAction } from "../../rooms/schema/PlayerInput.js";
import { StaminaSettings } from "../../rooms/schema/PlayerState.js";
import { UsteItemState } from "./UseItemState.js";
import { IdleState } from "./IdleState.js";
import { Run } from "./Run.js";
import { DashState } from "./DashState.js";

interface Position {
  x: number;
  y: number;
}

export interface PlayerMoveStep {
  sessionId: string;
  from: Position;
  to: Position;
  durationMs: number;
}

export interface PlayerMoveStepCancelled {
  sessionId: string;
  position: Position;
  durationMs: number;
}

export class MoveState extends State {
  public static readonly instance = new MoveState(1);

  public handleTransition(context: Context, stateMachine: StateMachine): void {
    const input = context.input;
    if (!input) {
      stateMachine.changeState(IdleState.instance);
      return;
    }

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
    } else if (!isMoving && !hasAction(actions, ActionFlag.WALK)) {
      stateMachine.changeState(IdleState.instance);
    }
  }

  public Update(context: Context, stateMachine: StateMachine, delta: number): void {
    const input = context.input;
    if (!input || (input.moveX === 0 && input.moveY === 0)) {
      stateMachine.exitState();
      return;
    }

    const playerdata = context.playerdata;
    const speed = playerdata.getMoveSpeed(1);
    playerdata.recoverStamina(StaminaSettings.walkRecoveryPerSecond, delta);
    playerdata.moveByDirection(context.blackBoard, input.moveX, input.moveY, speed, delta);
  }

  public Enter(context: Context, _stateMachine: StateMachine): void {
    context.playerdata.playerstate.actionState = "move";
    context.playerdata.client.send("state_entered:move");
  }

  public Exit(context: Context, _stateMachine: StateMachine): void {
    context.playerdata.client.send("state_exited:move");
  }
}
