import { BaseItemLogic } from "./BaseItemLogic.js";
import { IWeapon } from "./IWeapon.js";
import { DurabilityHandler } from "../objects/DurabilityHandler.js";
import { DLEventEnum } from "../Enums/DLEventEnum.js";
import { InventoryEnum } from "../Enums/InventoryEnum.js";
import { ItemState } from "../rooms/schema/ItemState.js";
import { BlackBoard } from "../roomdata/BlackBoard.js";
import { Player } from "../objects/Player.js";
import { useItemPayload } from "../commands/UseItemCommand.js";
import { DamageApplier } from "../helpers/DamageApplier.js";



export class AK36 extends BaseItemLogic<useItemPayload> implements IWeapon
{
    public use(blackBoard: BlackBoard, payload: useItemPayload, playerdata: Player, item: ItemState): void {
        console.log(`target ${payload.x}, ${payload.y}`);
        const target = payload;
        const cell = blackBoard.map.getCell(target.x, target.y);
        if(!cell)
        {
            playerdata.client.send("target invalid");
            return;
        }
        console.log(cell.player_id);
        if(cell.player_id||cell.player_id===0)
        {
            DamageApplier.takeDamage(blackBoard.playersdata[cell.player_id],this.damage,this.numberOfHit);
        }
        if(DurabilityHandler.handleItemDub(item,playerdata,payload.index))
        playerdata.client.send("gun shot");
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

