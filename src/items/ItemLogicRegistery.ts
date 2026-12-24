
import { DLEventEnum } from "../Enums/DLEventEnum.js";
import { StatsEnum } from "../Enums/StatsEnum.js";
import { BaseItemLogic } from "./BaseItemLogic.js";
import { Medkit } from "./Consummable/Medkit.js";
import { Gear } from "./Gear/Gear.js";
import { Axe } from "./Weapon/Axe.js";
import { Hammer } from "./Weapon/Hammer.js";
import { Sword } from "./Weapon/Sword.js";
export enum ItemCode{
    none=-1,
    sword=0,
    armor=1,
    medkit=2,
    hammer=3,
    axe=4,
}

export class ItemLogicRegistery{
    private static itemLogics: BaseItemLogic[] = [
        //Khai báo logic Item tại đây
        new Sword(ItemCode.sword,'Sword',1,30,DLEventEnum.none,'weapon',{active:0.6,end:1},10),
        new Gear(ItemCode.armor,'Armor',1,10,DLEventEnum.onHit,'gear',{active:1,end:1},0,[{statsIndex:StatsEnum.armor,value:0.25}]),
        new Medkit(ItemCode.medkit,'Medkit',1,5,DLEventEnum.none,'consummable',{active:3,end:3},10),
        new Hammer(ItemCode.hammer,'Hammer',1,30,DLEventEnum.none,'weapon',{active:1.5,end:2},15),
        new Axe(ItemCode.axe,'Axe',1,20,DLEventEnum.none,'weapon',{active:0.6,end:1},12)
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