import { ActionEnum } from "../../Enums/ActionEnum.js";
import { DashState } from "./DashState.js";
import { MoveState } from "./MoveState.js";
import { Run } from "./Run.js";
import { Context, State, StateMachine } from "./StateMachine.js";
import { UsteItemState } from "./UseItemState.js";

export class IdleState extends State{
    
    public static readonly instance = new IdleState(0);
    public handleTransition(context: Context, stateMachine: StateMachine): void {
        switch(context.input.action)
        {
            case ActionEnum.move:{stateMachine.changeState(MoveState.instance);break;};
            case ActionEnum.useItem:{stateMachine.changeState(UsteItemState.instance);break;};
            case ActionEnum.dash:{stateMachine.changeState(DashState.instance);break;};
            case ActionEnum.run:{stateMachine.changeState(Run.instance);break;};
            default: break;
        }
    }
    public Update(context: Context, stateMachine: StateMachine): void {}
    public Enter(context: Context, stateMachine: StateMachine): void {
        context.playerdata.client.send("state_entered:idle");
    }
    public Exit(context: Context, stateMachine: StateMachine): void {
        
    }
}
