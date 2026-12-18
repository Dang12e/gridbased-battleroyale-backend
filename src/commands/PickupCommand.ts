import { Client } from "colyseus";
import { Command } from "./Command.js";
import { InventoryEnum } from "../Enums/InventoryEnum.js";
import { ItemLogicRegistery } from "../items/ItemLogicRegistery.js";

import { BlackBoard } from "../roomdata/BlackBoard.js";
import { it } from "zod/locales";
import { Cell } from "../objects/Cell.js";
import { Player } from "../objects/Player.js";
import { BaseItemLogic } from "../items/BaseItemLogic.js";
import { nullItemState } from "../rooms/schema/ItemState.js";


export class PickupCommand extends Command<PickupPayload>
{
    public execute(client: Client, blackBoard: BlackBoard, payload: PickupPayload): void {
        const playerdata=blackBoard.playersdata[client.userData.slotId];
        const player=playerdata.playerstate;
        const cell= blackBoard.map.getCellbyPos(player.x,player.y);
        if(!cell) {playerdata.client.send("command_error:invalid_position");return;}
        this.pickup(cell,payload,blackBoard,playerdata);
        this.dropItemAtSlot(payload.index,playerdata,blackBoard);
        
        
        
    }
    private pickup(cell: Cell,payload: PickupPayload, blackBoard:BlackBoard,playerdata:Player)
    {
        const itemId=cell.itemIds.find(id=>{return id===payload.itemId});
        if(itemId)

            {
                const item=blackBoard.droppedItems.get(itemId)
                BaseItemLogic.toInventory(item,playerdata,payload.index,blackBoard);
                ItemLogicRegistery.getItemLogic(item.itemId).onPickup(playerdata,blackBoard,payload.index);

            }
            else
            {
                playerdata.client.send("command_error:invalid_item");
            }
    }
    private dropItemAtSlot(index:number,playerdata:Player,blackBoard:BlackBoard)
    {
        const item=playerdata.attributes.inventory[index];
        if(item&& item.itemId&& item!=nullItemState)
        {
        BaseItemLogic.drop(index,playerdata,blackBoard);
        ItemLogicRegistery.getItemLogic(item.itemId).onDrop(playerdata,blackBoard,index);
        }
    }
    
    
}
export interface PickupPayload
{
    
    index:number,
    itemId:string
}
