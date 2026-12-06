import { ItemLogicRegistery } from "../../items/ItemLogicRegistery.js";
import { Context, State, StateMachine } from "./StateMachine.js";

export class UsteItemState extends State{
    public Update(context: Context, stateMachine: StateMachine): void {
        if(--context.timer<=0)
        {
            if(context.selectedItem.itemId!=="none")
            {
                const itemLogic =ItemLogicRegistery.getItemLogic(context.selectedItem.itemTypeId);
                itemLogic.use(context.blackBoard,{x:context.target.x,y:context.target.y,index:context.selectedSlotId},context.playerdata,context.selectedItem);
            }
            stateMachine.exitState();
        }
    }
    public Enter(context: Context, stateMachine: StateMachine): void {
        context.timer=2;
    }
    public Exit(context: Context, stateMachine: StateMachine): void {
        context.timer=0;
    }
    
}