import { Client } from "colyseus";
import { GameMap } from "../roomdata/GameMap.js";
import { MyRoomState } from "../rooms/schema/MyRoomState.js";
import { Command } from "./Command.js";
import { ItemLogicRegistery } from "../items/ItemLogicRegistery.js";
import { Playerdata } from "../roomdata/Playerdata.js";
import { BlackBoard } from "../roomdata/BlackBoard.js";
import { InventoryEnum } from "../Enums/InventoryEnum.js";
import { UsteItemState } from "../objects/StateMachine.ts/UseItemState.js";

export class UseItemCommand extends Command<useItemPayload>
{
    public execute(client: Client, blackBoard: BlackBoard, payload: useItemPayload): void {
        const playerdata=blackBoard.playersdata[client.userData.slotId];
        if(payload.index<InventoryEnum.weapon||payload.index>InventoryEnum.maxValue)
        {
            client.send("invalid item");
            return;
        }
        const item=playerdata.getInventory()[payload.index];
        if(!item||!item.itemId||item.itemId==="none")
        {
            client.send("invalid item");
            return;
        }
        const stateMachine=playerdata.getStateMachine(blackBoard);
        stateMachine.changeState(new UsteItemState(),{
            ...stateMachine.getContext(),
            target:{x:payload.x,y:payload.y},
            selectedItem:item,
            selectedSlotId:payload.index,
            timer:0
        });
    }
    
    


}
export interface useItemPayload{
    x:number;
    y:number;
    index:InventoryEnum;
}

