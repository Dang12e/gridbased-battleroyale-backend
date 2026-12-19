export interface AttackHitbox {
  cx: number;
  cy: number;
  width: number;
  height: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  rangeTiles: number;
}

export class HitboxCalculator {
  /**
   * Tính hitbox hình chữ nhật xoay theo hướng di chuyển (trái/phải/lên/xuống):
   * - Kiếm (rangeTiles = 3, widthTiles = 1):
   *   + Trái / Phải: 3 ô ngang × 1 ô dọc (width = 3, height = 1)
   *   + Lên  / Xuống: 1 ô ngang × 3 ô dọc (width = 1, height = 3)
   * - Búa (rangeTiles = 3, widthTiles = 3):
   *   + Mọi hướng: 3 × 3 ô phía trước mặt
   */
  public static computeDirectionalHitbox(
    originX: number,
    originY: number,
    dirX: number,
    dirY: number,
    rangeTiles: number,
    widthTiles: number
  ): AttackHitbox {
    let dx = dirX;
    let dy = dirY;
    if (dx === 0 && dy === 0) {
      dx = 1;
      dy = 0;
    }

    const isHorizontal = Math.abs(dx) >= Math.abs(dy);
    let width: number;
    let height: number;
    let cx = originX;
    let cy = originY;

    if (isHorizontal) {
      const sign = dx >= 0 ? 1 : -1;
      width = rangeTiles;
      height = widthTiles;
      cx = originX + sign * (width / 2);
    } else {
      const sign = dy >= 0 ? 1 : -1;
      width = widthTiles;
      height = rangeTiles;
      cy = originY + sign * (height / 2);
    }

    return {
      cx,
      cy,
      width,
      height,
      minX: cx - width / 2,
      maxX: cx + width / 2,
      minY: cy - height / 2,
      maxY: cy + height / 2,
      rangeTiles: Math.max(width, height),
    };
  }

  /**
   * Kiểm tra mục tiêu (tâm px, py, bán kính targetRadius) có nằm trong hitbox không.
   */
  public static isPointInsideHitbox(
    px: number,
    py: number,
    hitbox: AttackHitbox,
    targetRadius = 0.35
  ): boolean {
    const closestX = Math.max(hitbox.minX, Math.min(px, hitbox.maxX));
    const closestY = Math.max(hitbox.minY, Math.min(py, hitbox.maxY));
    const dx = px - closestX;
    const dy = py - closestY;
    return dx * dx + dy * dy <= targetRadius * targetRadius;
  }
}
