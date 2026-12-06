import { Context, State, StateMachine } from "./StateMachine.js";
import { InventoryEnum } from "../../Enums/InventoryEnum.js";
import { ItemLogicRegistery } from "../../items/ItemLogicRegistery.js";

export class PickupState extends State
{
    public Update(context: Context, stateMachine: StateMachine): void {
        const item=context.blackBoard.droppedItems.get(context.selectedItem.itemId);
        const player=context.playerdata.playerstate;
        if(item&&item.x===player.x&&item.y===player.y)
        {
            const inventory=context.playerdata.getInventory();
            const replacedItem=inventory[context.selectedSlotId];
            
            if(replacedItem&&replacedItem.itemId!=="none"&&replacedItem.itemTypeId)
            {
                
                ItemLogicRegistery.getItemLogic(replacedItem.itemTypeId).drop(
                    context.selectedSlotId as InventoryEnum,
                    context.playerdata,
                    context.blackBoard
                );
            }
            ItemLogicRegistery.getItemLogic(item.itemTypeId).toInventory(
                item,
                context.playerdata,
                context.selectedSlotId as InventoryEnum,
                context.blackBoard
            );
        }
        else
        {
            context.playerdata.client.send("Invalid Item");
        }
        stateMachine.exitState();
    }
    public Enter(context: Context, stateMachine: StateMachine): void {
        
    }
    public Exit(context: Context, stateMachine: StateMachine): void {
        
    }

}