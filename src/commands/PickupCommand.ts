import { Client } from "colyseus";
import { Command } from "./Command.js";
import { InventoryEnum } from "../Enums/InventoryEnum.js";
import { ItemLogicRegistery } from "../items/ItemLogicRegistery.js";

import { BlackBoard } from "../roomdata/BlackBoard.js";
import { PickupState } from "../objects/StateMachine.ts/PickupState.js";

export class PickupCommand extends Command<PickupPayload>
{
    public execute(client: Client, blackBoard: BlackBoard, payload: PickupPayload): void {
        console.log(`payload: slot:${payload.index} itemid: ${payload.itemId}`)
        if(payload.index<InventoryEnum.weapon||payload.index>InventoryEnum.maxValue)
        {
            client.send('item index invalid');
            return;
        }
        const player=blackBoard.players[client.userData.slotId];
        const item=blackBoard.droppedItems.get(payload.itemId);
        if(item && item.x===player.x&&item.y===player.y)
        {
            const playerdata=blackBoard.playersdata[client.userData.slotId];
            const stateMachine=playerdata.getStateMachine(blackBoard);
            stateMachine.changeState(new PickupState(),{
                ...stateMachine.getContext(),
                selectedItem:item,
                selectedSlotId:payload.index
            });
        }
        else{
            client.send("Invalid Item");
            
        }
        
        
    }
    
    
}
export class PickupPayload
{
    
    constructor(public index:InventoryEnum,public itemId:string)
    {

    }
}
