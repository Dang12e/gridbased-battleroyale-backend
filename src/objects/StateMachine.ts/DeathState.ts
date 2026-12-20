import { StateCode } from "../../rooms/schema/PlayerState.js";
import { Context, State, StateMachine } from "./StateMachine.js";
import { ItemCode } from "../../items/ItemLogicRegistery.js";

export class DeathState extends State {
    public static readonly instance = new DeathState(2);

    public handleTransition(_context: Context, _stateMachine: StateMachine): void {
    }

    public Update(_context: Context, _stateMachine: StateMachine, _delta: number): void {
    }

    public Enter(context: Context, _stateMachine: StateMachine): void {
        context.playerdata.playerstate.state=StateCode.death;
        context.playerdata.playerstate.itemcode=ItemCode.none;
        context.playerdata.playerstate.stateTimer=0;
    }

    public Exit(context: Context, _stateMachine: StateMachine): void {
        
    }
}
