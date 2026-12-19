import { ArraySchema } from "@colyseus/schema";
import { ItemState, nullItemState } from "../rooms/schema/ItemState.js";
import { InventoryEnum } from "../Enums/InventoryEnum.js";
import {
  DEFAULT_PLAYER_LIVES,
  DefaultPlayerStats,
  PlayerState,
  StaminaSettings,
} from "../rooms/schema/PlayerState.js";
import { StatsEnum } from "../Enums/StatsEnum.js";
import { Client } from "colyseus";
import { CommandRegistery } from "../commands/CommandRegistery.js";
import { BlackBoard } from "../roomdata/BlackBoard.js";
import { Context, StateMachine } from "./StateMachine.ts/StateMachine.js";
import { IdleState } from "./StateMachine.ts/IdleState.js";
import { DeathState } from "./StateMachine.ts/DeathState.js";
import { AttackState } from "./StateMachine.ts/AttackState.js";
import { MyRoom } from "../rooms/MyRoom.js";
import { ActionFlag, PlayerInput, PlayerInputType } from "../rooms/schema/PlayerInput.js";
import { UniqueIdGenerator } from "../helpers/UniqueIdGenerator.js";
import { BaseItemLogic } from "../items/BaseItemLogic.js";
import { ItemLogicRegistery } from "../items/ItemLogicRegistery.js";

type PlayerInputStream = ReturnType<MyRoom["inputs"]["get"]>;

const EMPTY_INPUT: PlayerInputType = new PlayerInput({
  moveX: 0,
  moveY: 0,
  targetX: 0,
  targetY: 0,
  selectedSlot: 0,
  actions: ActionFlag.NONE,
});

function createEmptySlotItem(): ItemState {
  return new ItemState({
    itemId: nullItemState.itemId,
    itemTypeId: nullItemState.itemTypeId,
    category: nullItemState.category,
    durability: 0,
    x: nullItemState.x,
    y: nullItemState.y,
  });
}

export class Player {
  public playerstate: PlayerState = new PlayerState();
  private stateMachine: StateMachine | null = null;
  public attributes: PlayerAttributes;
  public lastMoveDir: { x: number; y: number } = { x: 1, y: 0 };
  private virtualInput: PlayerInputType | null = null;
  private deathHandled = false;
  private hpRegenPerSecond = 0;
  private hpRegenAccumulator = 0;
  private staminaRegenPerSecond = 0;

  constructor(
    public client: Client,
    public Id: number,
    ap: number,
    public inputStream: PlayerInputStream | undefined,
    public pendingCommand: TempCommand<any> | undefined = undefined,
    gear: IGear = { data: nullItemState, index: -1 },
    modifiers: Array<number> = new Array<number>(0, 0, 0, 0, 0),
    dlEvent: number = -1,
    inventory: Array<ItemState> = new Array<ItemState>(
      ...Array.from({ length: InventoryEnum.length }, () => createEmptySlotItem())
    )
  ) {
    this.playerstate.name = UniqueIdGenerator.generate("player");
    this.playerstate.hp = DefaultPlayerStats.stats[StatsEnum.maxHp];
    this.playerstate.stamina = DefaultPlayerStats.stats[StatsEnum.maxStamina];
    this.playerstate.lives = DEFAULT_PLAYER_LIVES;
    this.playerstate.moveSpeed = DefaultPlayerStats.stats[StatsEnum.speed];
    this.playerstate.armorDurability = 0;
    this.playerstate.armorMaxDurability = 0;
    this.playerstate.hpRegen = 0;
    this.playerstate.staminaRegen = 0;
    this.playerstate.actionState = "idle";
    this.playerstate.modifiers.push(...modifiers);
    this.attributes = { ap, gear, dlEvent, inventory };
  }

  public getMaxHp(): number {
    return DefaultPlayerStats.stats[StatsEnum.maxHp] + (this.playerstate.modifiers[StatsEnum.maxHp] ?? 0);
  }

  public getMaxStamina(): number {
    return (
      DefaultPlayerStats.stats[StatsEnum.maxStamina] +
      (this.playerstate.modifiers[StatsEnum.maxStamina] ?? 0)
    );
  }

  public getMoveSpeed(multiplier = 1): number {
    const baseSpeed = DefaultPlayerStats.stats[StatsEnum.speed] + (this.playerstate.modifiers[StatsEnum.speed] ?? 0);
    return Math.max(0, baseSpeed) * multiplier;
  }

  public getArmor(): number {
    return Math.min(
      0.85,
      Math.max(0, DefaultPlayerStats.stats[StatsEnum.armor] + (this.playerstate.modifiers[StatsEnum.armor] ?? 0))
    );
  }

  public isAlive(): boolean {
    return this.playerstate.hp > 0;
  }

  public canRespawn(): boolean {
    return !this.isAlive();
  }

  /**
   * Tính lại toàn bộ chỉ số cộng thêm từ các trang bị đang giữ trong HotBar/Inventory:
   * - Giáp (Armor): chỉ tính khi ở Ô 2 (InventoryEnum.gear)
   * - Giày (Boots), Vòng cổ (Necklace), Nhẫn (Ring): ĐƯỢC cộng dồn khi cầm nhiều món giống nhau
   * - Chỉ tăng giới hạn maxHp / maxStamina, KHÔNG tự cộng vào hp / stamina hiện tại
   *   để tránh lỗi spam nhặt-thả Nhẫn/Vòng cổ để hồi máu/stamina vô hạn.
   */
  public recalculateEquipmentModifiers(): void {
    const totals = [0, 0, 0, 0, 0];
    let totalHpRegen = 0;
    let totalStaminaRegen = 0;

    for (let slotIndex = 0; slotIndex < this.attributes.inventory.length; slotIndex++) {
      const item = this.attributes.inventory[slotIndex];
      if (!item || !item.itemId || item.itemId === "none") continue;
      if (!ItemLogicRegistery.hasItemLogic(item.itemTypeId)) continue;

      // Giáp chỉ phát huy tác dụng khi được trang bị ở Ô 2 (InventoryEnum.gear)
      if (item.itemTypeId === "Armor" && slotIndex !== InventoryEnum.gear) {
        continue;
      }

      const logic = ItemLogicRegistery.getItemLogic(item.itemTypeId);
      if (logic.hpRegenPerSecond > 0) {
        totalHpRegen += logic.hpRegenPerSecond;
      }
      if (logic.staminaRegenPerSecond > 0) {
        totalStaminaRegen += logic.staminaRegenPerSecond;
      }

      if (!logic.statBonuses) continue;

      for (const [statKey, bonus] of Object.entries(logic.statBonuses)) {
        const idx = Number(statKey);
        if (!Number.isNaN(idx) && idx >= 0 && idx < totals.length && typeof bonus === "number") {
          totals[idx] += bonus;
        }
      }
    }

    totals[StatsEnum.armor] = Math.min(0.85, totals[StatsEnum.armor]);

    for (let i = 0; i < totals.length; i++) {
      this.playerstate.modifiers[i] = totals[i];
    }

    this.hpRegenPerSecond = totalHpRegen;
    this.playerstate.hpRegen = totalHpRegen;
    if (totalHpRegen <= 0) {
      this.hpRegenAccumulator = 0;
    }

    this.staminaRegenPerSecond = totalStaminaRegen;
    this.playerstate.staminaRegen = totalStaminaRegen;

    // Đồng bộ trực tiếp moveSpeed & độ bền Giáp lên scalar PlayerState
    this.playerstate.moveSpeed = this.getMoveSpeed(1);
    this.syncArmorDurability();

    // Chỉ kẹp giá trị hiện tại không vượt quá giới hạn mới (KHÔNG tự heal/nạp khi tăng max)
    const newMaxHp = this.getMaxHp();
    if (this.isAlive()) {
      this.playerstate.hp = Math.min(newMaxHp, this.playerstate.hp);
    }

    const newMaxStamina = this.getMaxStamina();
    this.playerstate.stamina = Math.min(newMaxStamina, this.playerstate.stamina);
  }

  public syncArmorDurability(): void {
    const armorItem = this.attributes.inventory[InventoryEnum.gear];
    if (
      armorItem &&
      armorItem.itemId &&
      armorItem.itemId !== "none" &&
      armorItem.itemTypeId === "Armor" &&
      armorItem.durability > 0 &&
      ItemLogicRegistery.hasItemLogic(armorItem.itemTypeId)
    ) {
      const logic = ItemLogicRegistery.getItemLogic(armorItem.itemTypeId);
      this.playerstate.armorDurability = armorItem.durability;
      this.playerstate.armorMaxDurability = logic.maxDurability;
    } else {
      this.playerstate.armorDurability = 0;
      this.playerstate.armorMaxDurability = 0;
    }
  }

  public getWeaponInSlot(slotIndex: number): { item: ItemState; logic: BaseItemLogic } | null {
    if (slotIndex < 0 || slotIndex >= this.attributes.inventory.length) return null;
    const item = this.attributes.inventory[slotIndex];
    if (!item || !item.itemId || item.itemId === "none") return null;
    if (!ItemLogicRegistery.hasItemLogic(item.itemTypeId)) return null;

    const logic = ItemLogicRegistery.getItemLogic(item.itemTypeId);
    if (logic.category !== "weapon" || !logic.weaponSpec) return null;
    return { item, logic };
  }

  public applyDamage(rawDamage: number): number {
    if (!this.isAlive() || rawDamage <= 0) return 0;
    const armor = this.getArmor();
    const finalDamage = Math.max(0, Math.round(rawDamage * (1 - armor)));
    this.playerstate.hp = Math.max(0, this.playerstate.hp - finalDamage);
    return finalDamage;
  }

  public heal(amount: number): number {
    if (!this.isAlive() || amount <= 0) return 0;
    const prevHp = this.playerstate.hp;
    this.playerstate.hp = Math.min(this.getMaxHp(), this.playerstate.hp + amount);
    return this.playerstate.hp - prevHp;
  }

  public hasStamina(cost: number): boolean {
    return this.playerstate.stamina >= cost;
  }

  public consumeStamina(cost: number): boolean {
    if (cost <= 0) return true;
    if (this.playerstate.stamina < cost) return false;
    this.playerstate.stamina = Math.max(0, this.playerstate.stamina - cost);
    return true;
  }

  public drainStamina(ratePerSecond: number, delta: number): number {
    if (ratePerSecond <= 0 || delta <= 0) return 0;
    const prev = this.playerstate.stamina;
    this.playerstate.stamina = Math.max(0, this.playerstate.stamina - ratePerSecond * delta);
    return prev - this.playerstate.stamina;
  }

  public recoverStamina(ratePerSecond: number, delta: number): number {
    const effectiveRate = ratePerSecond + this.staminaRegenPerSecond;
    if (effectiveRate <= 0 || delta <= 0) return 0;
    const prev = this.playerstate.stamina;
    this.playerstate.stamina = Math.min(
      this.getMaxStamina(),
      this.playerstate.stamina + effectiveRate * delta
    );
    return this.playerstate.stamina - prev;
  }

  public moveByDirection(
    blackBoard: BlackBoard,
    moveX: number,
    moveY: number,
    speed: number,
    delta: number
  ): boolean {
    let mx = moveX;
    let my = moveY;
    if (mx === 0 && my === 0) return false;

    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }

    this.lastMoveDir = { x: mx, y: my };

    const player = this.playerstate;
    const fromX = player.x;
    const fromY = player.y;
    const minX = 0.5;
    const minY = 0.5;
    const maxX = blackBoard.map.width - 0.5;
    const maxY = blackBoard.map.height - 0.5;

    player.x = Math.max(minX, Math.min(maxX, player.x + mx * speed * delta));
    player.y = Math.max(minY, Math.min(maxY, player.y + my * speed * delta));

    blackBoard.map.updatePlayerCell(this.Id, fromX, fromY, player.x, player.y);
    return true;
  }

  public enterAttack(blackBoard: BlackBoard, lockDurationSeconds: number): void {
    const sm = this.getStateMachine(blackBoard);
    sm.getContext().attackLockDuration = lockDurationSeconds;
    sm.changeState(AttackState.instance, sm.getContext(), true);
  }

  /**
   * Khi chết: rơi toàn bộ vật phẩm đang giữ trên cả 7 ô ra xung quanh vị trí chết trên bản đồ.
   */
  public dropAllItems(blackBoard: BlackBoard): number {
    let droppedCount = 0;
    const baseX = this.playerstate.x;
    const baseY = this.playerstate.y;

    for (let i = 0; i < this.attributes.inventory.length; i++) {
      const item = this.attributes.inventory[i];
      if (!item || !item.itemId || item.itemId === "none") continue;

      const angle = droppedCount * ((Math.PI * 2) / 7);
      const radius = droppedCount === 0 ? 0 : 0.45;
      const dropX = Math.max(
        0.5,
        Math.min(blackBoard.map.width - 0.5, baseX + Math.cos(angle) * radius)
      );
      const dropY = Math.max(
        0.5,
        Math.min(blackBoard.map.height - 0.5, baseY + Math.sin(angle) * radius)
      );

      const dropped = new ItemState({
        itemId: item.itemId,
        itemTypeId: item.itemTypeId,
        category: item.category,
        durability: item.durability,
        x: dropX,
        y: dropY,
      });

      blackBoard.map.getCellbyPos(dropX, dropY)?.itemIds.push(dropped.itemId);
      blackBoard.droppedItems.set(dropped.itemId, dropped);

      this.attributes.inventory[i] = createEmptySlotItem();
      this.updateInventory(i);
      droppedCount++;
    }

    if (droppedCount > 0) {
      this.recalculateEquipmentModifiers();
    }
    return droppedCount;
  }

  /**
   * Xử lý chết đúng 1 lần cho mỗi lần hết máu: rơi toàn bộ đồ, vào DeathState (vô hạn mạng chơi).
   */
  public handleDeath(blackBoard: BlackBoard): boolean {
    if (this.deathHandled) return false;
    this.deathHandled = true;
    this.hpRegenAccumulator = 0;
    this.dropAllItems(blackBoard);
    this.enterDeath(blackBoard);
    return true;
  }

  public enterDeath(blackBoard: BlackBoard): void {
    const sm = this.getStateMachine(blackBoard);
    sm.changeState(DeathState.instance, sm.getContext(), false);
  }

  public respawn(blackBoard: BlackBoard, x: number, y: number): boolean {
    this.deathHandled = false;
    this.hpRegenAccumulator = 0;
    const fromX = this.playerstate.x;
    const fromY = this.playerstate.y;
    this.playerstate.hp = this.getMaxHp();
    this.playerstate.stamina = this.getMaxStamina();
    this.playerstate.x = x;
    this.playerstate.y = y;
    blackBoard.map.updatePlayerCell(this.Id, fromX, fromY, x, y);
    const sm = this.getStateMachine(blackBoard);
    sm.changeState(IdleState.instance, sm.getContext(), true);
    return true;
  }

  public resetForNewMatch(blackBoard: BlackBoard, x: number, y: number): void {
    this.deathHandled = false;
    this.hpRegenAccumulator = 0;
    this.pendingCommand = undefined;

    for (let i = 0; i < this.attributes.inventory.length; i++) {
      this.attributes.inventory[i] = createEmptySlotItem();
    }
    this.recalculateEquipmentModifiers();
    this.syncFullInventory();

    const fromX = this.playerstate.x;
    const fromY = this.playerstate.y;
    this.playerstate.lives = DEFAULT_PLAYER_LIVES;
    this.playerstate.hp = this.getMaxHp();
    this.playerstate.stamina = this.getMaxStamina();
    this.playerstate.x = x;
    this.playerstate.y = y;
    blackBoard.map.updatePlayerCell(this.Id, fromX, fromY, x, y);

    const sm = this.getStateMachine(blackBoard);
    sm.changeState(IdleState.instance, sm.getContext(), true);
  }

  public updateInventory(index: InventoryEnum) {
    const item = this.attributes.inventory[index] ?? nullItemState;
    this.client.send("inventorychange", {
      index,
      item: {
        itemId: item.itemId,
        itemTypeId: item.itemTypeId,
        category: item.category,
        durability: item.durability,
        x: item.x,
        y: item.y,
      },
    });
  }

  public syncFullInventory(): void {
    for (let i = 0; i < this.attributes.inventory.length; i++) {
      this.updateInventory(i);
    }
  }

  public instantiate(playersdata: Array<Player>, players: ArraySchema<PlayerState>, client: Client) {
    playersdata.push(this);
    players.push(this.playerstate);
    client.userData = { slotId: this.Id } satisfies SlotId;
    this.playerstate.sessionId = this.client.sessionId;
  }

  public setVirtualInput(input: PlayerInputType): void {
    this.virtualInput = input;
  }

  private applyPassiveHpRegen(delta: number): void {
    if (!this.isAlive() || this.hpRegenPerSecond <= 0 || delta <= 0) {
      this.hpRegenAccumulator = 0;
      return;
    }

    const maxHp = this.getMaxHp();
    if (this.playerstate.hp >= maxHp) {
      this.hpRegenAccumulator = 0;
      return;
    }

    this.hpRegenAccumulator += this.hpRegenPerSecond * delta;
    if (this.hpRegenAccumulator >= 1) {
      const healAmount = Math.floor(this.hpRegenAccumulator);
      this.hpRegenAccumulator -= healAmount;
      this.heal(healAmount);
    }
  }

  public update(blackBoard: BlackBoard, delta: number) {
    const stateMachine = this.getStateMachine(blackBoard);

    if (this.pendingCommand && this.isAlive()) {
      CommandRegistery.exacuteCommand(
        this.pendingCommand.command_id,
        this.client,
        blackBoard,
        this.pendingCommand.payload
      );
      this.pendingCommand = undefined;
    }

    this.applyPassiveHpRegen(delta);

    // Nếu là Bot AI (dùng virtualInput thay vì WebSocket inputStream)
    if (this.virtualInput) {
      stateMachine.getContext().input = this.virtualInput;
      this.virtualInput = null;
      if (!this.isAlive()) {
        this.enterDeath(blackBoard);
      }
      stateMachine.update(delta);
      return;
    }

    // Tiêu thụ từng input trong buffer theo đúng thứ tự (1-for-1 với Client Reconciler)
    let processedAny = false;
    if (this.inputStream) {
      for (const cmd of this.inputStream) {
        processedAny = true;
        stateMachine.getContext().input = cmd;
        if (!this.isAlive()) {
          this.enterDeath(blackBoard);
        }
        stateMachine.update(delta);
      }
    }

    if (!processedAny) {
      if (!this.isAlive()) {
        this.enterDeath(blackBoard);
      } else if (this.playerstate.actionState === "attack") {
        stateMachine.update(delta);
      } else if (this.playerstate.actionState === "idle") {
        this.recoverStamina(StaminaSettings.idleRecoveryPerSecond, delta);
      }
    }
  }

  public pushCommand<TPayload>(command: TempCommand<TPayload>) {
    this.pendingCommand = command;
  }

  public getStateMachine(blackBoard: BlackBoard): StateMachine {
    if (!this.stateMachine) {
      const idleState = IdleState.instance;
      const context: Context = {
        playerdata: this,
        timer: 0,
        blackBoard,
        input: EMPTY_INPUT,
        selectedSlot: -1,
        selectedTarget: { x: this.playerstate.x, y: this.playerstate.y },
        selectedItem: nullItemState,
        timeline: undefined,
        dashDir: { x: 1, y: 0 },
        hasActivatedItem: false,
        attackLockDuration: 0.3,
      };
      this.stateMachine = new StateMachine(idleState, idleState, context);
    }
    return this.stateMachine;
  }
}

export interface PlayerAttributes {
  ap: number;
  gear: IGear;
  dlEvent: number;
  inventory: Array<ItemState>;
}

export interface IGear {
  data: ItemState;
  index: number;
}

export interface SlotId {
  slotId: number;
}

export interface TempCommand<TPayload> {
  command_id: string;
  payload: TPayload;
}
