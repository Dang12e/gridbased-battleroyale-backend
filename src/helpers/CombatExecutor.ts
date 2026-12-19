import { BlackBoard } from "../roomdata/BlackBoard.js";
import { Player } from "../objects/Player.js";
import { InventoryEnum } from "../Enums/InventoryEnum.js";
import { ItemLogicRegistery } from "../items/ItemLogicRegistery.js";
import { HitboxCalculator } from "./HitboxCalculator.js";
import { DamageApplier } from "./DamageApplier.js";
import { DurabilityHandler } from "../objects/DurabilityHandler.js";

export const WEAPON_ATTACK_LOCK_SEC: Record<string, number> = {
  Sword: 0.3,
  Hammer: 1.0,
};

/**
 * Xử lý tập trung logic chiến đấu & dùng item hồi phục cho cả Người chơi thật và Bot:
 * - Kiếm: hitbox 3 ô ngang × 1 ô dọc, 15 DMG, 12 STA
 * - Búa:  hitbox 3 ô ngang × 3 ô dọc, 50 DMG, 25 STA
 * - Chưa có vũ khí ở Ô 1 -> KHÔNG ra đòn, KHÔNG phát animation
 * - Khóa đứng yên (AttackState) trong suốt thời gian ra đòn
 */
export class CombatExecutor {
  public static executeUseConsumable(
    blackBoard: BlackBoard,
    player: Player,
    slotIndex: number
  ): boolean {
    if (!player.isAlive()) return false;

    const item = player.attributes.inventory[slotIndex];
    if (!item || !item.itemId || item.itemId === "none") return false;
    if (!ItemLogicRegistery.hasItemLogic(item.itemTypeId)) return false;

    const logic = ItemLogicRegistery.getItemLogic(item.itemTypeId);
    if (logic.category !== "consummable") return false;

    if (!player.consumeStamina(logic.staminaCost)) {
      player.client.send("error", { message: "not enough stamina" });
      return false;
    }

    const prevHp = player.playerstate.hp;
    const ctx = player.getStateMachine(blackBoard).getContext();
    ctx.selectedSlot = slotIndex;
    logic.use(ctx, item);
    const healed = Math.max(0, player.playerstate.hp - prevHp);

    blackBoard.broadcast("player:heal", {
      sessionId: player.client.sessionId,
      amount: healed,
      hp: player.playerstate.hp,
      maxHp: player.getMaxHp(),
    });
    return true;
  }

  public static executeAttack(
    blackBoard: BlackBoard,
    attacker: Player,
    dirX: number,
    dirY: number,
    selectedSlot: number = InventoryEnum.weapon
  ): boolean {
    if (!attacker.isAlive()) return false;

    const selectedItem = attacker.attributes.inventory[selectedSlot];

    // Quy tắc: Vũ khí nằm ở ô 3..7 (index >= 2) KHÔNG được dùng trực tiếp — phải nhấn Z đổi lên ô 1!
    if (
      selectedSlot >= InventoryEnum.item1 &&
      selectedItem &&
      selectedItem.itemId !== "none" &&
      selectedItem.category === "weapon"
    ) {
      attacker.client.send("error", {
        message: "Vũ khí ở ô 3-7 không dùng được! Nhấn Z để chuyển lên ô 1.",
      });
      return false;
    }

    // Nếu ô đang chọn là vật phẩm hồi máu (Medkit) -> dùng hồi máu thay vì đánh
    if (
      selectedItem &&
      selectedItem.itemId !== "none" &&
      selectedItem.category === "consummable"
    ) {
      return this.executeUseConsumable(blackBoard, attacker, selectedSlot);
    }

    // Chỉ vũ khí được trang bị ở Ô 1 (InventoryEnum.weapon = 0) mới dùng để đánh.
    // Khi khởi đầu chưa có vũ khí ở Ô 1 -> không tấn công, không chạy animation nào cả.
    const equippedWeapon = attacker.getWeaponInSlot(InventoryEnum.weapon);
    if (!equippedWeapon || !equippedWeapon.logic.weaponSpec) {
      return false;
    }

    const weaponType = equippedWeapon.item.itemTypeId;
    const horizontalTiles = equippedWeapon.logic.weaponSpec.rangeTiles;
    const verticalTiles = equippedWeapon.logic.weaponSpec.widthTiles;
    const damage = equippedWeapon.logic.weaponSpec.damage;
    const staminaCost = equippedWeapon.logic.staminaCost;
    const lockDurationSec = WEAPON_ATTACK_LOCK_SEC[weaponType] ?? 0.3;

    if (!attacker.consumeStamina(staminaCost)) {
      attacker.client.send("error", { message: "not enough stamina" });
      return false;
    }

    // Đứng im tại chỗ trong suốt thời gian ra đòn để hitbox luôn nằm chuẩn trước mặt
    attacker.enterAttack(blackBoard, lockDurationSec);

    const ax = attacker.playerstate.x;
    const ay = attacker.playerstate.y;
    const hitbox = HitboxCalculator.computeDirectionalHitbox(
      ax,
      ay,
      dirX,
      dirY,
      horizontalTiles,
      verticalTiles
    );

    blackBoard.broadcast("player:attack", {
      sessionId: attacker.client.sessionId,
      weaponType,
      x: ax,
      y: ay,
      dirX,
      dirY,
      hitbox,
      lockDurationMs: Math.round(lockDurationSec * 1000),
    });

    let hitAny = false;
    for (const target of blackBoard.playersdata) {
      if (target === attacker || !target.isAlive()) continue;
      if (HitboxCalculator.isPointInsideHitbox(target.playerstate.x, target.playerstate.y, hitbox)) {
        hitAny = true;
        DamageApplier.takeDamage(target, damage, 1, blackBoard, attacker.client.sessionId);
      }
    }

    if (hitAny) {
      DurabilityHandler.handleItemDub(equippedWeapon.item, attacker, InventoryEnum.weapon);
    }

    return true;
  }
}
