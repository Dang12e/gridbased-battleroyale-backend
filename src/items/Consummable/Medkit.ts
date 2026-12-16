import { InventoryEnum } from "../../Enums/InventoryEnum.js";
import { DurabilityHandler } from "../../objects/DurabilityHandler.js";
import { Player } from "../../objects/Player.js";
import { Context } from "../../objects/StateMachine.ts/StateMachine.js";
import { BlackBoard } from "../../roomdata/BlackBoard.js";
import { ItemState } from "../../rooms/schema/ItemState.js";
import { BaseItemLogic } from "../BaseItemLogic.js";

export class Medkit extends BaseItemLogic{
    public use(context: Context, item: ItemState): void {
        DurabilityHandler.handleItemDub(item,context.playerdata,context.selectedSlot);
        context.playerdata.playerstate.hp+=20;
    }
    public onBroken(playerdata: Player, item: ItemState): void {
        
    }
    public onDrop(playerdata: Player, blackBoard: BlackBoard, index: InventoryEnum): void {
        
    }
    public onPickup(playerdata: Player, blackBoard: BlackBoard, index: InventoryEnum): void {
        
    }
    
}