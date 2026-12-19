import { DLEventEnum } from "../Enums/DLEventEnum.js";
import { StatsEnum } from "../Enums/StatsEnum.js";
import { BaseItemLogic } from "./BaseItemLogic.js";
import { Medkit } from "./Consummable/Medkit.js";
import { StatGear } from "./Gear/StatGear.js";
import { Hammer } from "./Weapon/Hammer.js";
import { Sword } from "./Weapon/Sword.js";

export class ItemLogicRegistery {
  private static itemLogics: Map<string, BaseItemLogic> = new Map<string, BaseItemLogic>([
    // Vũ khí
    ["Sword", new Sword("Sword", 1, 30, DLEventEnum.none, "weapon", { active: 0.15, end: 0.35 }, 12)],
    ["Hammer", new Hammer("Hammer", 1, 25, DLEventEnum.none, "weapon", { active: 0.35, end: 0.7 }, 25)],

    // Trang bị cộng chỉ số
    [
      "Boots",
      new StatGear("Boots", 0, 20, DLEventEnum.none, "gear", { active: 0.1, end: 0.1 }, {
        [StatsEnum.speed]: 2.5,
      }),
    ],
    [
      "Necklace",
      new StatGear(
        "Necklace",
        0,
        20,
        DLEventEnum.none,
        "gear",
        { active: 0.1, end: 0.1 },
        {
          [StatsEnum.maxStamina]: 40,
        },
        0,
        5
      ),
    ],
    [
      "Ring",
      new StatGear(
        "Ring",
        0,
        20,
        DLEventEnum.none,
        "gear",
        { active: 0.1, end: 0.1 },
        {
          [StatsEnum.maxHp]: 40,
        },
        1
      ),
    ],
    [
      "Armor",
      new StatGear("Armor", 1, 10, DLEventEnum.onHit, "gear", { active: 0.1, end: 0.1 }, {
        [StatsEnum.armor]: 0.3,
      }),
    ],

    // Tiêu hao
    ["Medkit", new Medkit("Medkit", 1, 3, DLEventEnum.none, "consummable", { active: 0.5, end: 0.5 }, 5)],
  ]);

  public static getItemLogic(typeId: string): BaseItemLogic {
    const itemlogic = this.itemLogics.get(typeId);
    if (!itemlogic) {
      console.error(`[ItemLogicRegistery] Không tìm thấy logic cho itemTypeId: "${typeId}"`);
      throw new Error(`ItemLogic cho ID "${typeId}" không tồn tại.`);
    }
    return itemlogic;
  }

  public static hasItemLogic(typeId: string): boolean {
    return this.itemLogics.has(typeId);
  }
}
