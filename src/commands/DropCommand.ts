import { Client } from "colyseus";
import { Command } from "./Command.js";
import { BlackBoard } from "../roomdata/BlackBoard.js";
import { nullItemState } from "../rooms/schema/ItemState.js";
import { BaseItemLogic } from "../items/BaseItemLogic.js";
import { ItemLogicRegistery } from "../items/ItemLogicRegistery.js";

export class DropCommand extends Command<number>{
    public execute(client: Client, blackBoard: BlackBoard, payload: number): void {
        const playerdata=blackBoard.playersdata[client.userData.slotId];
        const item=playerdata.attributes.inventory[payload];
        if(item&& item.itemId && item!=nullItemState&& item.code!=-1)
        {
           const itemLogic=ItemLogicRegistery.getItemLogic(item.code);
           itemLogic.onDrop(playerdata,blackBoard,payload);
           BaseItemLogic.drop(payload,playerdata,blackBoard);
           
        }
    }
   

}