import { BaseItemLogic } from "./BaseItemLogic.js";
import { IWeapon } from "./IWeapon.js";
import { DurabilityHandler } from "../objects/DurabilityHandler.js";
import { DLEventEnum } from "../Enums/DLEventEnum.js";
import { InventoryEnum } from "../Enums/InventoryEnum.js";
import { ItemState } from "../rooms/schema/ItemState.js";
import { BlackBoard } from "../roomdata/BlackBoard.js";
import { Player } from "../objects/Player.js";
import { useItemPayload } from "../commands/UseItemCommand.js";



export class AK36 extends BaseItemLogic<useItemPayload> implements IWeapon
{
    public use(blackBoard: BlackBoard, payload: useItemPayload, playerdata: Player, item: ItemState): void {
        const cell = blackBoard.map.getCell(payload.x, payload.y);
        if(!cell)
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
            objectsManager.spawnBullet(
                playerdata.client,
                payload.x,
                payload.y,
                {travelTime:1,damage:this.damage,armorDamage:0,numberofHit:this.numberOfHit},
                blackBoard
            );
        }
    }
    public onBroken(playerdata: Player, item: ItemState): void {
        
    }
    public onPickup(playerdata: Player, blackBoard: BlackBoard, index: InventoryEnum): void {
        
    }
   
    
    public onDrop(playerdata:Player,blackBoard:BlackBoard , index: InventoryEnum): void {

    }
    
    
    
    
    constructor(id:string,durabilityCost:number,maxDurability:number,dllossevent:DLEventEnum,category:string,
        range: number,
    diagonalAttack: boolean,
    damage: number,
    numberOfHit: number,
    )
    {
        super(id,durabilityCost,maxDurability,dllossevent,category);
        this.range=range;
        this.diagonalAttack=diagonalAttack;
        this.damage=damage
        this.numberOfHit=numberOfHit;
    }
    range: number;
    diagonalAttack: boolean;
    damage: number;
    numberOfHit: number;

    
   
    
   
    

    
    

    public onEquip(playerdata:Player,blackBoard:BlackBoard,index:InventoryEnum,item:ItemState): void {

    }

    

   
   
    



}

