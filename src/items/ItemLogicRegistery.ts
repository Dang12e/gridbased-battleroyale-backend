
import { DLEventEnum } from "../Enums/DLEventEnum.js";
import { BaseItemLogic } from "./BaseItemLogic.js";
import { Medkit } from "./Consummable/Medkit.js";
import { Gear } from "./Gear/Gear.js";
import { Sword } from "./Weapon/Sword.js";
export enum ItemCode{
    none=-1,
    sword=0,
    armor=1,
    medkit=2
}

export class ItemLogicRegistery{
    private static itemLogics: BaseItemLogic[] = [
        //Khai báo logic Item tại đây
        new Sword(ItemCode.sword,'Sword',2,30,DLEventEnum.none,'weapon',{active:1,end:1},10),
        new Gear(ItemCode.armor,'Armor',1,10,DLEventEnum.onHit,'gear',{active:1,end:1},0),
        new Medkit(ItemCode.medkit,'Medkit',1,5,DLEventEnum.none,'consummable',{active:3,end:3},10)
    ];

    public static getItemLogic(code:number): BaseItemLogic
    {
        const itemlogic=this.itemLogics[code];
        if (!itemlogic) {
            console.error(`[ItemLogicRegistery] Không tìm thấy logic cho item code: "${code}"`);
            throw new Error(`ItemLogic cho code "${code}" không tồn tại.`);
        }
        return itemlogic;
    }
}