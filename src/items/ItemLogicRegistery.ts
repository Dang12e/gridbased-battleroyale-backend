
import { DLEventEnum } from "../Enums/DLEventEnum.js";
import { BaseItemLogic } from "./BaseItemLogic.js";
import { Medkit } from "./Consummable/Medkit.js";
import { Gear } from "./Gear/Gear.js";
import { Sword } from "./Weapon/Sword.js";

export class ItemLogicRegistery{
    private static itemLogics:Map<string,BaseItemLogic>=new Map<string,BaseItemLogic>([
        //Khai báo logic Item tại đây
        ['Sword',new Sword('Sword',2,30,DLEventEnum.none,'weapon',{active:0.5,end:1},10)],
        ['Armor',new Gear('Armor',1,10,DLEventEnum.onHit,'gear',{active:1,end:1},0)],
        ['Medkit',new Medkit('Medkit',1,5,DLEventEnum.none,'consummable',{active:3,end:3},10)]
    ]);

    public static getItemLogic(id:string)
    {
       
        const itemlogic=this.itemLogics.get(id);
        if (!itemlogic) {
            console.error(`[ItemLogicRegistery] Không tìm thấy logic cho itemId: "${id}"`);
            throw new Error(`ItemLogic cho ID "${id}" không tồn tại.`);
        }
        return itemlogic;

    }
}