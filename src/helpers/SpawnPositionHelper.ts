import { BlackBoard } from "../roomdata/BlackBoard.js";

/**
 * Chọn vị trí spawn/respawn ngẫu nhiên trên toàn bộ bản đồ (có đệm biên an toàn),
 * ưu tiên vị trí cách xa các nhân vật đang sống khác để tránh spawn chồng lên nhau.
 */
export class SpawnPositionHelper {
  public static getRandomSpawnPosition(
    blackBoard: BlackBoard,
    minDistanceFromOthers = 8,
    marginTiles = 2,
    maxAttempts = 20
  ): { x: number; y: number } {
    const map = blackBoard.map;
    const minX = marginTiles;
    const maxX = Math.max(minX + 1, map.width - marginTiles);
    const minY = marginTiles;
    const maxY = Math.max(minY + 1, map.height - marginTiles);
    const minDistSq = minDistanceFromOthers * minDistanceFromOthers;

    let bestPos = {
      x: minX + Math.floor(Math.random() * (maxX - minX)) + 0.5,
      y: minY + Math.floor(Math.random() * (maxY - minY)) + 0.5,
    };
    let bestNearestDistSq = -1;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const cx = minX + Math.floor(Math.random() * (maxX - minX)) + 0.5;
      const cy = minY + Math.floor(Math.random() * (maxY - minY)) + 0.5;

      let nearestDistSq = Infinity;
      for (const other of blackBoard.playersdata) {
        if (!other.isAlive()) continue;
        const dx = other.playerstate.x - cx;
        const dy = other.playerstate.y - cy;
        const dSq = dx * dx + dy * dy;
        if (dSq < nearestDistSq) {
          nearestDistSq = dSq;
        }
      }

      if (nearestDistSq >= minDistSq) {
        return { x: cx, y: cy };
      }

      if (nearestDistSq > bestNearestDistSq) {
        bestNearestDistSq = nearestDistSq;
        bestPos = { x: cx, y: cy };
      }
    }

    return bestPos;
  }
}
