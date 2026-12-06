import { Client } from "colyseus";
import { GameMap } from "../roomdata/GameMap.js";
import { MyRoomState } from "../rooms/schema/MyRoomState.js";
import { Command } from "./Command.js";
import { InventoryEnum } from "../Enums/InventoryEnum.js";
import { ItemLogicRegistery } from "../items/ItemLogicRegistery.js";
import { Playerdata } from "../roomdata/Playerdata.js";
import { BlackBoard } from "../roomdata/BlackBoard.js";
import { DropState } from "../objects/StateMachine.ts/DropState.js";

export class DropCommand extends Command<number>{
    public execute(client: Client, blackBoard: BlackBoard, payload: number): void {
        const index=Number(payload);
        const playerdata=blackBoard.playersdata[client.userData.slotId];
        const item=playerdata.getInventory()[index];
        if(index<InventoryEnum.weapon||index>InventoryEnum.maxValue||!item||!item.itemId||item.itemId==="none")
        {
            client.send("cant drop");
            return;
        }
        const stateMachine=playerdata.getStateMachine(blackBoard);
        stateMachine.changeState(new DropState(),{
            ...stateMachine.getContext(),
            selectedItem:item,
            selectedSlotId:index
        });
    }
   

}