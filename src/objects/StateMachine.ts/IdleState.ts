import { ActionFlag, hasAction } from "../../rooms/schema/PlayerInput.js";
import { DashState } from "./DashState.js";
import { Walk } from "./Walk.js";
import { Run } from "./Run.js";
import { Context, State, StateMachine } from "./StateMachine.js";
import { UsteItemState } from "./UseItemState.js";
import { StaminaSettings, StateCode } from "../../rooms/schema/PlayerState.js";
import { ItemCode } from "../../items/ItemLogicRegistery.js";

export class IdleState extends State{
    
    public static readonly instance = new IdleState(0);
    public handleTransition(context: Context, stateMachine: StateMachine): void {
        const actions = context.input.actions;
        if (hasAction(actions, ActionFlag.USE_ITEM)) {
            stateMachine.changeState(UsteItemState.instance);
        } else if (
            hasAction(actions, ActionFlag.ROLL) &&
            context.playerdata.playerstate.stamina >= StaminaSettings.rollCost
        ) {
            stateMachine.changeState(DashState.instance);
        } else if (
            hasAction(actions, ActionFlag.RUN) &&
            context.playerdata.playerstate.stamina > 20
        ) {
            stateMachine.changeState(Run.instance);
        } else if (hasAction(actions, ActionFlag.WALK)) {
            stateMachine.changeState(Walk.instance);
        }
    }
    public Update(context: Context, stateMachine: StateMachine, delta: number): void {
        const playerState = context.playerdata.playerstate;
        playerState.stamina = Math.min(
            StaminaSettings.max,
            playerState.stamina + StaminaSettings.idleRecoveryPerSecond * delta
        );
    }
    public Enter(context: Context, stateMachine: StateMachine): void {
        context.playerdata.playerstate.state=StateCode.idle;
        context.playerdata.playerstate.itemcode=ItemCode.none;
        context.playerdata.playerstate.stateTimer=1;
       
        
    }
    public Exit(context: Context, stateMachine: StateMachine): void {
        
    }
}
