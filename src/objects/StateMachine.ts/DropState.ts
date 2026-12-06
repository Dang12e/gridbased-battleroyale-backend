import { Context, State, StateMachine } from "./StateMachine.js";
import { InventoryEnum } from "../../Enums/InventoryEnum.js";
import { ItemLogicRegistery } from "../../items/ItemLogicRegistery.js";

export class DropState extends State
{
    public Update(context: Context, stateMachine: StateMachine): void {
        const item=context.playerdata.getInventory()[context.selectedSlotId];
        if(item&&item.itemId!=="none")
        {
            ItemLogicRegistery.getItemLogic(item.itemTypeId).drop(
                context.selectedSlotId as InventoryEnum,
                context.playerdata,
                context.blackBoard
            );
        }
        stateMachine.exitState();
    }
    public Enter(context: Context, stateMachine: StateMachine): void {
        
    }
    public Exit(context: Context, stateMachine: StateMachine): void {
        
    }

}