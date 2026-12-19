import { InventoryEnum } from "../Enums/InventoryEnum.js";
import { DLEventEnum } from "../Enums/DLEventEnum.js";
import { StatsEnum } from "../Enums/StatsEnum.js";
import { ItemState, nullItemState } from "../rooms/schema/ItemState.js";
import { BlackBoard } from "../roomdata/BlackBoard.js";
import { Player } from "../objects/Player.js";
import { Context } from "../objects/StateMachine.ts/StateMachine.js";

export interface WeaponHitboxSpec {
  rangeTiles: number;
  widthTiles: number;
  damage: number;
}

export abstract class BaseItemLogic {
  constructor(
    public id: string,
    public readonly durabilityCost: number,
    public readonly maxDurability: number,
    public readonly durabilityLossEvent: DLEventEnum,
    public readonly category: string,
    public readonly timeLine: Timeline,
    public readonly staminaCost: number = 0,
    public readonly statBonuses?: Partial<Record<StatsEnum, number>>,
    public readonly weaponSpec?: WeaponHitboxSpec,
    public readonly hpRegenPerSecond: number = 0,
    public readonly staminaRegenPerSecond: number = 0
  ) {}

  public abstract use(context: Context, item: ItemState): void;
  public abstract onBroken(playerdata: Player, item: ItemState): void;
  public abstract onDrop(playerdata: Player, blackBoard: BlackBoard, index: InventoryEnum): void;
  public abstract onPickup(playerdata: Player, blackBoard: BlackBoard, index: InventoryEnum): void;

  protected unsubEvent(dlevent: number) {
    dlevent = -1;
  }

  protected subEvent(dlevent: number) {
    dlevent = this.durabilityLossEvent;
  }

  public static toInventory(
    item: ItemState,
    playerdata: Player,
    index: InventoryEnum,
    blackBoard: BlackBoard
  ) {
    blackBoard.map.getCellbyPos(item.x, item.y)?.removeItemById(item.itemId);
    blackBoard.droppedItems.delete(item.itemId);

    const invItem = new ItemState({
      itemId: item.itemId,
      itemTypeId: item.itemTypeId,
      category: item.category,
      durability: item.durability,
      x: 0,
      y: 0,
    });
    playerdata.attributes.inventory[index] = invItem;
    playerdata.updateInventory(index);
  }

  public static drop(index: InventoryEnum, playerdata: Player, blackBoard: BlackBoard) {
    const item = playerdata.attributes.inventory[index];
    if (!item || !item.itemId || item.itemId === "none") return;

    const dropX = Math.max(0.5, Math.min(blackBoard.map.width - 0.5, playerdata.playerstate.x));
    const dropY = Math.max(0.5, Math.min(blackBoard.map.height - 0.5, playerdata.playerstate.y));

    const temp = new ItemState({
      itemId: item.itemId,
      itemTypeId: item.itemTypeId,
      category: item.category,
      durability: item.durability,
      x: dropX,
      y: dropY,
    });

    blackBoard.map.getCellbyPos(temp.x, temp.y)?.itemIds.push(temp.itemId);
    blackBoard.droppedItems.set(temp.itemId, temp);

    playerdata.attributes.inventory[index] = new ItemState({
      itemId: nullItemState.itemId,
      itemTypeId: nullItemState.itemTypeId,
      category: nullItemState.category,
      durability: 0,
      x: nullItemState.x,
      y: nullItemState.y,
    });
    playerdata.updateInventory(index);
  }

  protected static removeRef(itemslot: ItemState, nullitem: ItemState) {
    itemslot.assign(nullitem);
  }
}

export interface Timeline {
  active: number;
  end: number;
}
