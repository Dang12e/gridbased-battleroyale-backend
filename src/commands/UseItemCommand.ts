import { Client } from "colyseus";
import { GameMap } from "../roomdata/GameMap.js";
import { MyRoomState } from "../rooms/schema/MyRoomState.js";
import { Command } from "./Command.js";
import { ItemLogicRegistery } from "../items/ItemLogicRegistery.js";
import { Playerdata } from "../roomdata/Playerdata.js";
import { BlackBoard } from "../roomdata/BlackBoard.js";
import { InventoryEnum } from "../Enums/InventoryEnum.js";

export class UseItemCommand extends Command<useItemPayload>
{
    public execute(client: Client, blackBoard: BlackBoard, payload: useItemPayload): void {
        const playerdata=blackBoard.playersdata[client.userData.slotId];
       const item=playerdata.getInventory()[payload.index];
       
       if(item&&item.itemId&&item.itemId!="none")
       {
        
        ItemLogicRegistery.getItemLogic(item.itemTypeId).use(blackBoard,payload,playerdata,item);
       }
       else client.send("invalid item")
    }
    
    


}
export interface useItemPayload{
    x:number;
    y:number;
    index:InventoryEnum;
}

