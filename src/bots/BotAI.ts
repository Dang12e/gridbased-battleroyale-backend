import { BlackBoard } from "../roomdata/BlackBoard.js";
import { Player } from "../objects/Player.js";
import { ActionFlag, addAction, PlayerInput, PlayerInputType } from "../rooms/schema/PlayerInput.js";
import { InventoryEnum } from "../Enums/InventoryEnum.js";
import { ItemState } from "../rooms/schema/ItemState.js";
import { CommandRegistery } from "../commands/CommandRegistery.js";
import { CombatExecutor } from "../helpers/CombatExecutor.js";
import { SpawnPositionHelper } from "../helpers/SpawnPositionHelper.js";
import { StaminaSettings } from "../rooms/schema/PlayerState.js";

const BOT_RESPAWN_DELAY_SEC = 4.0;
const BOT_PICKUP_DISTANCE = 1.65;

/**
 * Bộ não AI điều khiển từng Bot:
 * - Tự chạy / đi bộ / dash quản lý stamina
 * - Tự tìm và nhặt item (Vũ khí vào ô 1, Giáp vào ô 2, Giày/Vòng cổ/Nhẫn/Medkit vào ô 3..7)
 * - Tự đổi vũ khí mạnh hơn lên ô 1 (SwapCommand) và dùng Medkit khi máu thấp
 * - Tự chọn mục tiêu đối thủ gần nhất (người chơi hoặc bot khác) để áp sát & đánh nhau
 */
export class BotAI {
  private attackCooldown = 0;
  private dashCooldown = 0;
  private healCooldown = 0;
  private respawnTimer = 0;
  private wanderTimer = 0;
  private wanderTarget: { x: number; y: number } = { x: 25, y: 25 };

  constructor(public readonly player: Player) {}

  public update(blackBoard: BlackBoard, delta: number): void {
    if (this.attackCooldown > 0) this.attackCooldown -= delta;
    if (this.dashCooldown > 0) this.dashCooldown -= delta;
    if (this.healCooldown > 0) this.healCooldown -= delta;

    // 1. Chờ hồi sinh nếu Bot đã bị hạ gục và vẫn còn mạng (mỗi Bot có 3 mạng)
    if (!this.player.isAlive()) {
      this.player.setVirtualInput(this.makeIdleInput());
      if (!this.player.canRespawn()) {
        return;
      }
      this.respawnTimer += delta;
      if (this.respawnTimer >= BOT_RESPAWN_DELAY_SEC) {
        this.respawnTimer = 0;
        const spawn = SpawnPositionHelper.getRandomSpawnPosition(blackBoard);
        if (this.player.respawn(blackBoard, spawn.x, spawn.y)) {
          blackBoard.broadcast("player:respawned", {
            sessionId: this.player.client.sessionId,
            x: spawn.x,
            y: spawn.y,
            livesRemaining: this.player.playerstate.lives,
          });
        }
      }
      return;
    }

    this.respawnTimer = 0;

    // 2. Nếu đang trong AttackState -> đứng im cho đến khi ra đòn xong
    if (this.player.playerstate.actionState === "attack") {
      this.player.setVirtualInput(this.makeIdleInput());
      return;
    }

    // 3. Tự động trang bị vũ khí/giáp đang nằm trong túi (ô 3..7) lên ô 1 / ô 2
    this.autoEquipFromBag(blackBoard);

    // 4. Tự dùng Medkit khi HP <= 65%
    if (
      this.healCooldown <= 0 &&
      this.player.playerstate.hp <= this.player.getMaxHp() * 0.65
    ) {
      const medkitSlot = this.findBagSlotByType("Medkit");
      if (medkitSlot !== -1 && CombatExecutor.executeUseConsumable(blackBoard, this.player, medkitSlot)) {
        this.healCooldown = 1.5;
      }
    }

    // 5. Tìm đối thủ gần nhất & vật phẩm cần loot
    const nearestEnemy = this.findNearestEnemy(blackBoard);
    const enemyDist = nearestEnemy
      ? Math.hypot(
          nearestEnemy.playerstate.x - this.player.playerstate.x,
          nearestEnemy.playerstate.y - this.player.playerstate.y
        )
      : Infinity;

    const lootChoice = this.findDesiredLoot(blackBoard, enemyDist);

    // 6. Ưu tiên loot đồ (nếu chưa có vũ khí/giáp hoặc có đồ ngon gần mà địch chưa áp sát)
    if (lootChoice) {
      const { item, targetSlot, dist } = lootChoice;
      if (dist <= BOT_PICKUP_DISTANCE) {
        CommandRegistery.exacuteCommand("pickup", this.player.client, blackBoard, {
          index: targetSlot,
          itemId: item.itemId,
        });
        this.player.setVirtualInput(this.makeIdleInput());
        return;
      }

      const cmd = this.steerTowards(item.x, item.y, true, false);
      this.player.setVirtualInput(cmd);
      return;
    }

    // 7. Săn và giao tranh với đối thủ gần nhất (chỉ tấn công khi đã có vũ khí ở Ô 1)
    const weapon = this.player.getWeaponInSlot(InventoryEnum.weapon);
    if (nearestEnemy && weapon) {
      const ex = nearestEnemy.playerstate.x;
      const ey = nearestEnemy.playerstate.y;
      const dx = ex - this.player.playerstate.x;
      const dy = ey - this.player.playerstate.y;

      const weaponType = weapon.item.itemTypeId;
      const inSwordHitRange =
        weaponType === "Sword" &&
        ((Math.abs(dx) <= 2.9 && Math.abs(dy) <= 0.75) ||
          (Math.abs(dy) <= 2.9 && Math.abs(dx) <= 0.75));
      const inHammerHitRange =
        weaponType === "Hammer" &&
        ((Math.abs(dx) <= 2.9 && Math.abs(dy) <= 1.6) ||
          (Math.abs(dy) <= 2.9 && Math.abs(dx) <= 1.6));

      if (inSwordHitRange || inHammerHitRange) {
        if (this.attackCooldown <= 0) {
          const dirX = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 1 : -1) : 0;
          const dirY = Math.abs(dy) > Math.abs(dx) ? (dy >= 0 ? 1 : -1) : 0;
          const attacked = CombatExecutor.executeAttack(
            blackBoard,
            this.player,
            dirX,
            dirY,
            InventoryEnum.weapon
          );
          if (attacked) {
            this.attackCooldown = weaponType === "Hammer" ? 1.35 : 0.75;
          }
        }
        this.player.setVirtualInput(this.makeIdleInput());
        return;
      }

      const allowDash = enemyDist >= 3.2 && enemyDist <= 6.0 && this.dashCooldown <= 0;
      const cmd = this.steerTowards(ex, ey, true, allowDash);
      if ((cmd.actions & ActionFlag.ROLL) !== 0) {
        this.dashCooldown = 3.0;
      }
      this.player.setVirtualInput(cmd);
      return;
    }

    // 8. Tuần tra nhẹ quanh khu vực trung tâm nếu chưa có mục tiêu
    this.wanderTimer -= delta;
    const distToWander = Math.hypot(
      this.wanderTarget.x - this.player.playerstate.x,
      this.wanderTarget.y - this.player.playerstate.y
    );
    if (this.wanderTimer <= 0 || distToWander < 0.8) {
      this.wanderTimer = 2.5 + Math.random() * 2;
      this.wanderTarget = {
        x: 4 + Math.random() * Math.max(1, blackBoard.map.width - 8),
        y: 4 + Math.random() * Math.max(1, blackBoard.map.height - 8),
      };
    }
    this.player.setVirtualInput(this.steerTowards(this.wanderTarget.x, this.wanderTarget.y, false, false));
  }

  private autoEquipFromBag(blackBoard: BlackBoard): void {
    const inv = this.player.attributes.inventory;

    // Nếu Ô 1 chưa có vũ khí -> tìm Kiếm/Búa trong ô 3..7 chuyển lên Ô 1
    const slot1 = inv[InventoryEnum.weapon];
    const hasWeaponInSlot1 = !!(slot1 && slot1.itemId && slot1.itemId !== "none");
    if (!hasWeaponInSlot1) {
      for (let i = InventoryEnum.item1; i <= InventoryEnum.maxValue; i++) {
        if (inv[i] && inv[i].itemId !== "none" && inv[i].category === "weapon") {
          CommandRegistery.exacuteCommand("swap", this.player.client, blackBoard, {
            fromIndex: i,
            toIndex: InventoryEnum.weapon,
          });
          break;
        }
      }
    }

    // Nếu Ô 2 chưa có Giáp -> tìm Giáp trong ô 3..7 chuyển lên Ô 2
    const slot2 = inv[InventoryEnum.gear];
    const hasArmorInSlot2 = !!(slot2 && slot2.itemId && slot2.itemId !== "none");
    if (!hasArmorInSlot2) {
      const armorBagSlot = this.findBagSlotByType("Armor");
      if (armorBagSlot !== -1) {
        CommandRegistery.exacuteCommand("swap", this.player.client, blackBoard, {
          fromIndex: armorBagSlot,
          toIndex: InventoryEnum.gear,
        });
      }
    }
  }

  private findNearestEnemy(blackBoard: BlackBoard): Player | null {
    let best: Player | null = null;
    let bestDistSq = Infinity;
    const px = this.player.playerstate.x;
    const py = this.player.playerstate.y;

    for (const other of blackBoard.playersdata) {
      if (other === this.player || !other.isAlive()) continue;
      const dx = other.playerstate.x - px;
      const dy = other.playerstate.y - py;
      const distSq = dx * dx + dy * dy;
      if (distSq < bestDistSq) {
        bestDistSq = distSq;
        best = other;
      }
    }
    return best;
  }

  private findDesiredLoot(
    blackBoard: BlackBoard,
    nearestEnemyDist: number
  ): { item: ItemState; targetSlot: number; dist: number } | null {
    const inv = this.player.attributes.inventory;
    const hasWeapon = !!(inv[InventoryEnum.weapon] && inv[InventoryEnum.weapon].itemId !== "none");
    const hasArmor = !!(inv[InventoryEnum.gear] && inv[InventoryEnum.gear].itemId !== "none");
    const emptyBagSlot = this.findEmptyBagSlot();

    // Nếu đã có vũ khí và địch đã ở rất gần (< 3.5 ô) -> tập trung đánh nhau trước!
    if (hasWeapon && nearestEnemyDist < 3.5) {
      return null;
    }

    const px = this.player.playerstate.x;
    const py = this.player.playerstate.y;

    let bestChoice: { item: ItemState; targetSlot: number; dist: number; score: number } | null =
      null;

    blackBoard.droppedItems.forEach((item) => {
      let targetSlot = -1;
      let priorityWeight = 0;
      let maxSearchDist = 0;

      if (item.category === "weapon") {
        if (!hasWeapon) {
          targetSlot = InventoryEnum.weapon;
          priorityWeight = 120;
          maxSearchDist = 45;
        } else if (emptyBagSlot !== -1 && inv[InventoryEnum.weapon].itemTypeId !== item.itemTypeId) {
          targetSlot = emptyBagSlot;
          priorityWeight = 15;
          maxSearchDist = 5;
        }
      } else if (item.itemTypeId === "Armor" && !hasArmor) {
        targetSlot = InventoryEnum.gear;
        priorityWeight = 70;
        maxSearchDist = 12;
      } else if (emptyBagSlot !== -1) {
        if (
          item.itemTypeId === "Boots" ||
          item.itemTypeId === "Necklace" ||
          item.itemTypeId === "Ring"
        ) {
          if (this.findBagSlotByType(item.itemTypeId) === -1) {
            targetSlot = emptyBagSlot;
            priorityWeight = 50;
            maxSearchDist = 10;
          }
        } else if (item.itemTypeId === "Medkit") {
          if (this.findBagSlotByType("Medkit") === -1) {
            targetSlot = emptyBagSlot;
            priorityWeight = 45;
            maxSearchDist = 9;
          }
        }
      }

      if (targetSlot === -1) return;

      const dist = Math.hypot(item.x - px, item.y - py);
      if (dist > maxSearchDist) return;

      const score = priorityWeight - dist * 4;
      if (!bestChoice || score > bestChoice.score) {
        bestChoice = { item, targetSlot, dist, score };
      }
    });

    if (!bestChoice) return null;
    const chosen = bestChoice as { item: ItemState; targetSlot: number; dist: number; score: number };
    return { item: chosen.item, targetSlot: chosen.targetSlot, dist: chosen.dist };
  }

  private findEmptyBagSlot(): number {
    const inv = this.player.attributes.inventory;
    for (let i = InventoryEnum.item1; i <= InventoryEnum.maxValue; i++) {
      if (!inv[i] || !inv[i].itemId || inv[i].itemId === "none") {
        return i;
      }
    }
    return -1;
  }

  private findBagSlotByType(typeId: string): number {
    const inv = this.player.attributes.inventory;
    for (let i = InventoryEnum.item1; i <= InventoryEnum.maxValue; i++) {
      if (inv[i] && inv[i].itemId !== "none" && inv[i].itemTypeId === typeId) {
        return i;
      }
    }
    return -1;
  }

  private steerTowards(
    targetX: number,
    targetY: number,
    allowSprint: boolean,
    allowDash: boolean
  ): PlayerInputType {
    const dx = targetX - this.player.playerstate.x;
    const dy = targetY - this.player.playerstate.y;
    const deadzone = 0.2;

    const moveX = Math.abs(dx) > deadzone ? (dx > 0 ? 1 : -1) : 0;
    const moveY = Math.abs(dy) > deadzone ? (dy > 0 ? 1 : -1) : 0;

    let actions: number = ActionFlag.NONE;
    if (moveX !== 0 || moveY !== 0) {
      actions = addAction(actions, ActionFlag.WALK);
      const stamina = this.player.playerstate.stamina;

      if (allowDash && stamina >= StaminaSettings.rollCost + 35) {
        actions = addAction(actions, ActionFlag.ROLL);
      } else if (allowSprint && stamina > 30) {
        actions = addAction(actions, ActionFlag.RUN);
      }
    }

    return new PlayerInput({
      moveX,
      moveY,
      targetX: Math.round(targetX),
      targetY: Math.round(targetY),
      selectedSlot: InventoryEnum.weapon,
      actions,
    });
  }

  private makeIdleInput(): PlayerInputType {
    return new PlayerInput({
      moveX: 0,
      moveY: 0,
      targetX: 0,
      targetY: 0,
      selectedSlot: InventoryEnum.weapon,
      actions: ActionFlag.NONE,
    });
  }
}
