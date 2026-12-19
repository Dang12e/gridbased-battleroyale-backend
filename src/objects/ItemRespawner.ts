import { BlackBoard } from "../roomdata/BlackBoard.js";
import { ItemDropper } from "./ItemsDropper.js";

const RESPAWN_POOL: readonly string[] = [
  "Sword",
  "Hammer",
  "Boots",
  "Necklace",
  "Ring",
  "Armor",
  "Medkit",
];

export interface ItemRespawnerOptions {
  intervalSec?: number;
  itemsPerWave?: number;
  maxDroppedItems?: number;
}

/**
 * Tự động respawn vật phẩm liên tục trên bản đồ theo chu kỳ
 * để người chơi & 4 Bot luôn có trang bị, vũ khí và Medkit để nhặt.
 */
export class ItemRespawner {
  private timer = 0;
  private readonly intervalSec: number;
  private readonly itemsPerWave: number;
  private readonly maxDroppedItems: number;

  constructor(
    private readonly blackBoard: BlackBoard,
    options: ItemRespawnerOptions = {}
  ) {
    this.intervalSec = options.intervalSec ?? 4.5;
    this.itemsPerWave = options.itemsPerWave ?? 2;
    this.maxDroppedItems = options.maxDroppedItems ?? 60;
  }

  public update(delta: number): void {
    this.timer += delta;
    if (this.timer < this.intervalSec) return;
    this.timer -= this.intervalSec;

    this.spawnWave();
  }

  public spawnWave(): number {
    let spawned = 0;
    const map = this.blackBoard.map;

    for (let i = 0; i < this.itemsPerWave; i++) {
      if (this.blackBoard.droppedItems.size >= this.maxDroppedItems) break;

      const type = RESPAWN_POOL[Math.floor(Math.random() * RESPAWN_POOL.length)];
      // Respawn ngẫu nhiên đều trên toàn bộ bản đồ (tránh sát biên 2 ô)
      const x = 2 + Math.floor(Math.random() * Math.max(1, map.width - 4)) + 0.5;
      const y = 2 + Math.floor(Math.random() * Math.max(1, map.height - 4)) + 0.5;

      ItemDropper.spawnItemAt(map, this.blackBoard.droppedItems, type, x, y);
      spawned++;
    }

    return spawned;
  }
}
