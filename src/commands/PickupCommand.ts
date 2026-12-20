import { Client } from "colyseus";
import { Command } from "./Command.js";
import { InventoryEnum } from "../Enums/InventoryEnum.js";
import { ItemLogicRegistery } from "../items/ItemLogicRegistery.js";

import { BlackBoard } from "../roomdata/BlackBoard.js";
import { Cell } from "../objects/Cell.js";
import { Player } from "../objects/Player.js";
import { BaseItemLogic } from "../items/BaseItemLogic.js";
import { ItemState, nullItemState } from "../rooms/schema/ItemState.js";


export class PickupCommand extends Command<PickupPayload>
{
    public execute(client: Client, blackBoard: BlackBoard, payload: PickupPayload): void {
        const playerdata=blackBoard.playersdata[client.userData.slotId];
        const player=playerdata.playerstate;
        const cell= blackBoard.map.getCellbyPos(player.x,player.y);
        if(!cell) {playerdata.client.send("command_error:invalid_position");return;}
        const item=this.findPickupItem(cell,payload,blackBoard);
        if(!item)
        {
            playerdata.client.send("command_error:invalid_item");
            return;
        }
        const itemLogic=ItemLogicRegistery.getItemLogic(item.code);
        this.dropItemAtSlot(payload.index,playerdata,blackBoard);
        BaseItemLogic.toInventory(item,playerdata,payload.index,blackBoard);
        itemLogic.onPickup(playerdata,blackBoard,payload.index);
    }
    private findPickupItem(cell: Cell,payload: PickupPayload, blackBoard:BlackBoard): ItemState | undefined
    {
        const itemId=cell.itemIds.find(id=>{return id===payload.itemId});
        return itemId ? blackBoard.droppedItems.get(itemId) : undefined;
    }
    private dropItemAtSlot(index:number,playerdata:Player,blackBoard:BlackBoard)
    {
        const item=playerdata.attributes.inventory[index];
        
        if(item&& item.itemId&& item!=nullItemState&&item.code!=-1)
        {
            const itemLogic=ItemLogicRegistery.getItemLogic(item.code);
            itemLogic.onDrop(playerdata,blackBoard,index);
            BaseItemLogic.drop(index,playerdata,blackBoard);
        }
    }
    
    
}
export interface PickupPayload
{
    
    index:number,
    itemId:string
}
