import { Client } from "colyseus";
import { Command } from "./Command.js";
import { InventoryEnum } from "../Enums/InventoryEnum.js";
import { ItemLogicRegistery } from "../items/ItemLogicRegistery.js";

import { BlackBoard } from "../roomdata/BlackBoard.js";

export class PickupCommand extends Command<PickupPayload>
{
    public execute(client: Client, blackBoard: BlackBoard, payload: PickupPayload): void {
        console.log(`payload: slot:${payload.index} itemid: ${payload.itemId}`)
        if(payload.index>InventoryEnum.maxValue)
        {
            client.send('item index invalid');
        }
        const player=blackBoard.players[client.userData.slotId];
        const playerdata=blackBoard.playersdata[client.userData.slotId];
        const droppedItems=blackBoard.droppedItems;
        const item=droppedItems.get(payload.itemId);
        
        if(item && (item.x==player.x&&item.y==player.y))
        {
            
            const inventory=playerdata.getInventory();
            const drop=inventory[payload.index];
            if(drop&&drop.itemId&& drop.itemTypeId!="none") ItemLogicRegistery.getItemLogic(drop.itemTypeId).drop(payload.index,playerdata,blackBoard)
            ItemLogicRegistery.getItemLogic(item.itemTypeId).toInventory(item,playerdata,payload.index,blackBoard);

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
