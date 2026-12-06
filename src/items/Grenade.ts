import { useItemPayload } from "../commands/UseItemCommand.js";
import { DLEventEnum } from "../Enums/DLEventEnum.js";
import { InventoryEnum } from "../Enums/InventoryEnum.js";
import { BlackBoard } from "../roomdata/BlackBoard.js";
import { ItemState } from "../rooms/schema/ItemState.js";
import { Player } from "../objects/Player.js";
import { AoEData } from "../objects/InteractiveObjects/AoE.js";
import { BaseItemLogic } from "./BaseItemLogic.js";
import { DurabilityHandler } from "../objects/DurabilityHandler.js";

export class Grenade extends BaseItemLogic<useItemPayload>{
    constructor(
        id: string,
        durabilityCost: number,
        maxDurability: number,
        durabilityLossEvent: DLEventEnum,
        category: string,
        private aoEData: AoEData
    ){
        super(id,durabilityCost,maxDurability,durabilityLossEvent,category);
    }

    public use(blackBoard: BlackBoard, payload: useItemPayload, playerdata: Player, item: ItemState): void {
        const targetCell=blackBoard.map.getCell(payload.x,payload.y);
        if(!targetCell)
        {
            playerdata.client.send("target invalid");
            return;
        }
        const objectsManager=blackBoard.activeObjectsManager;
        if(!objectsManager)
        {
            throw new Error("Active objects manager is not available.");
        }
        if(DurabilityHandler.handleItemDub(item,playerdata,payload.index))
        {
            objectsManager.spawnAoE(
                playerdata.client,
                payload.x,
                payload.y,
                {...this.aoEData},
                blackBoard
            );
        }
    }

    public onBroken(playerdata: Player, item: ItemState): void {}
    public onDrop(playerdata: Player, blackBoard: BlackBoard, index: InventoryEnum): void {}
    public onPickup(playerdata: Player, blackBoard: BlackBoard, index: InventoryEnum): void {}
}
