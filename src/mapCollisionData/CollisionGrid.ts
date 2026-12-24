import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export interface TiledLayer {
  name: string;
  type: string;
  width?: number;
  height?: number;
  data?: number[];
}

export interface TiledMapJson {
  width: number;
  height: number;
  tilewidth: number;
  tileheight: number;
  layers: TiledLayer[];
}

export class CollisionGrid {
  public readonly width: number;
  public readonly height: number;
  public readonly tileWidth: number;
  public readonly tileHeight: number;
  // Dùng boolean[][] đúng ý bạn, hoặc Uint8Array(width * height) nếu muốn tối ưu cache/GC
  public readonly grid: boolean[][];

  constructor(map: TiledMapJson, collisionLayerName = "collision") {
    this.width = map.width;
    this.height = map.height;
    this.tileWidth = map.tilewidth;
    this.tileHeight = map.tileheight;

    const layer = map.layers.find(
      (l) => l.type === "tilelayer" && l.name === collisionLayerName
    );
    if (!layer?.data) {
      throw new Error(`Missing tilelayer "${collisionLayerName}"`);
    }

    this.grid = Array.from({ length: this.height }, (_, y) =>
      Array.from({ length: this.width }, (_, x) => layer.data![y * this.width + x] !== 0)
    );
  }

  public isTileBlocked(tx: number, ty: number): boolean {
    if (tx < 0 || ty < 0 || tx >= this.width || ty >= this.height) {
      return true; // Coi ngoài biên map là tường để chặn đi ra ngoài
    }
    return this.grid[ty][tx];
  }

  public isWorldBlocked(worldX: number, worldY: number): boolean {
    const tx = Math.floor(worldX / this.tileWidth);
    const ty = Math.floor(worldY / this.tileHeight);
    return this.isTileBlocked(tx, ty);
  }
}

export const collisionCache = new Map<string, CollisionGrid>();

export function preloadCollisionMaps(mapsDir: string, entries: Array<{ id: string; file: string; layer?: string }>) {
  for (const entry of entries) {
    const fullPath = path.join(mapsDir, entry.file);
    const raw = JSON.parse(fs.readFileSync(fullPath, "utf8")) as TiledMapJson;
    collisionCache.set(entry.id, new CollisionGrid(raw, entry.layer ?? "collision"));
  }
}

export function getCollisionGrid(mapId: string): CollisionGrid {
  const grid = collisionCache.get(mapId);
  if (!grid) {
    throw new Error(`Collision map not preloaded: ${mapId}`);
  }
  return grid;
}
preloadCollisionMaps(__dirname,[{id:"collision",file:"BYmap50x50x16.json",layer:"collision"}]);