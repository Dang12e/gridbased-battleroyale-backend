import { StateCode } from "../../rooms/schema/PlayerState.js";
import { Context, State, StateMachine } from "./StateMachine.js";
import { ItemCode } from "../../items/ItemLogicRegistery.js";
import { nullItemState } from "../../rooms/schema/ItemState.js";
import { BaseItemLogic } from "../../items/BaseItemLogic.js";

export class DeathState extends State {
    public static readonly instance = new DeathState(2);

    public handleTransition(_context: Context, _stateMachine: StateMachine): void {
    }

    public Update(_context: Context, _stateMachine: StateMachine, _delta: number): void {
        
    }

    public Enter(context: Context, _stateMachine: StateMachine): void {
        const playerstate=context.playerdata.playerstate;
        playerstate.state=StateCode.death;
        playerstate.itemcode=ItemCode.none;
        playerstate.stateTimer=1.2;
        const inventory=context.playerdata.attributes.inventory;
        inventory.forEach((item,index)=>
        {
            if(item!=nullItemState&&item.itemId&&item.itemId!='none')
            {
                BaseItemLogic.drop(index,context.playerdata,context.blackBoard);
            }
        });
        
        
    }

    public Exit(context: Context, _stateMachine: StateMachine): void {
        
    }
}
