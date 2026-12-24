import { InventoryEnum } from "../../Enums/InventoryEnum.js";
import { DurabilityHandler } from "../../objects/DurabilityHandler.js";
import { ConeWave } from "../../objects/InteractiveObjects/ConeWave.js";
import { Wave, WaveData } from "../../objects/InteractiveObjects/Wave.js";
import { Player } from "../../objects/Player.js";
import { Context } from "../../objects/StateMachine.ts/StateMachine.js";
import { BlackBoard } from "../../roomdata/BlackBoard.js";
import { ItemState } from "../../rooms/schema/ItemState.js";
import { BaseItemLogic } from "../BaseItemLogic.js";

export class Hammer extends BaseItemLogic{
    public use(context: Context, item: ItemState): void {
        
        const blackBoard=context.blackBoard;
        const manager=blackBoard.activeObjsManager;
       const coneƯave= blackBoard.activeObjsManager.acquireObj<ConeWave>('coneWave');
       const data:WaveData={numberOfHit:1,damage:20,direction:context.selectedDir,hitTimeGap:0.3,maxDistance:4};
       manager.spawn<WaveData>(coneƯave,context.playerdata,data,blackBoard,this);
       DurabilityHandler.handleItemDub(item,context.playerdata,context.selectedSlot);
    }
    
    public onBroken(playerdata: Player, item: ItemState): void {
        
    }
    public onDrop(playerdata: Player, blackBoard: BlackBoard, index: InventoryEnum): void {
        
    }
    public onPickup(playerdata: Player, blackBoard: BlackBoard, index: InventoryEnum): void {
        
    }

}
