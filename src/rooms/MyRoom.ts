import { Room, Client, CloseCode } from "colyseus";
import { MyRoomState } from "./schema/MyRoomState.js";
import { Player, SlotId } from "../objects/Player.js";
import { ArraySchema, MapSchema } from "@colyseus/schema";
import { ItemState } from "./schema/ItemState.js";
import { PlayerState } from "./schema/PlayerState.js";
import { InventoryEnum } from "../Enums/InventoryEnum.js";

import { BlackBoard } from "../roomdata/BlackBoard.js";
import { SERVER_TICK_INTERVAL_MS, SERVER_TICK_RATE_HZ } from "../roomdata/GameTiming.js";
import { MyRoomMessages } from "./MyRoomMessages.js";
import { PlayerInput, PlayerInputType, VALID_ACTION_MASK } from "./schema/PlayerInput.js";
import { ItemDropper, ItemRequirement } from "../objects/ItemsDropper.js";
import { ItemRespawner } from "../objects/ItemRespawner.js";
import { BotManager } from "../bots/BotManager.js";
import { SpawnPositionHelper } from "../helpers/SpawnPositionHelper.js";

export interface MyRoomCreateOptions {
  botCount?: number;
  itemRespawnIntervalSec?: number;
}

export class MyRoom extends Room<{ state: MyRoomState; input: PlayerInputType }> {
  testitemid: number;
  maxClients = 8;
  state = new MyRoomState({
    droppedItems: new MapSchema<ItemState>(),
    players: new ArraySchema<PlayerState>(),
  });

  private blackBoard: BlackBoard;
  private botManager!: BotManager;
  private itemRespawner!: ItemRespawner;

  inputs = this.defineInput(PlayerInput, {
    bufferMaxSize: 16,
    sanitize: {
      moveX: [-1, 1],
      moveY: [-1, 1],
      targetX: [-50, 50],
      targetY: [-50, 50],
      selectedSlot: [0, InventoryEnum.maxValue],
      actions: [0, VALID_ACTION_MASK],
    },
  });

  messages = new MyRoomMessages(() => this.blackBoard).messages;

  onCreate(options: MyRoomCreateOptions = {}) {
    this.blackBoard = new BlackBoard(
      this.state.players,
      this.state.droppedItems,
      this.inputs,
      (type, payload) => this.broadcast(type, payload)
    );
    this.blackBoard.onRestartMatch = () => this.restartMatch();

    this.patchRate = SERVER_TICK_INTERVAL_MS;
    this.setTickrate();
    this.spawnInitialLoot();

    this.botManager = new BotManager(this.blackBoard);
    const botCount = options?.botCount ?? 4;
    if (botCount > 0) {
      this.botManager.spawnBots(botCount);
    }

    this.itemRespawner = new ItemRespawner(this.blackBoard, {
      intervalSec: options?.itemRespawnIntervalSec ?? 4.5,
      itemsPerWave: 2,
      maxDroppedItems: 65,
    });
  }

  private spawnInitialLoot(): void {
    // Cụm đồ khởi đầu quanh khu vực trung tâm cho cả người chơi & 4 bot
    const starterItems: Array<{ type: string; x: number; y: number }> = [
      // Trung tâm cho người chơi
      { type: "Sword", x: 23.5, y: 24.5 },
      { type: "Hammer", x: 24.5, y: 24.5 },
      { type: "Boots", x: 25.5, y: 24.5 },
      { type: "Necklace", x: 26.5, y: 24.5 },
      { type: "Ring", x: 23.5, y: 26.5 },
      { type: "Armor", x: 24.5, y: 26.5 },
      { type: "Medkit", x: 25.5, y: 26.5 },
      // Vòng ngoài quanh vị trí 4 Bot
      { type: "Sword", x: 21.5, y: 22.5 },
      { type: "Hammer", x: 28.5, y: 22.5 },
      { type: "Sword", x: 21.5, y: 27.5 },
      { type: "Hammer", x: 28.5, y: 27.5 },
      { type: "Armor", x: 22.5, y: 21.5 },
      { type: "Armor", x: 27.5, y: 21.5 },
      { type: "Armor", x: 22.5, y: 28.5 },
      { type: "Boots", x: 27.5, y: 28.5 },
      { type: "Medkit", x: 20.5, y: 25.5 },
      { type: "Medkit", x: 29.5, y: 25.5 },
      { type: "Ring", x: 25.5, y: 22.5 },
      { type: "Necklace", x: 25.5, y: 28.5 },
    ];

    for (const entry of starterItems) {
      ItemDropper.spawnItemAt(
        this.blackBoard.map,
        this.state.droppedItems,
        entry.type,
        entry.x,
        entry.y
      );
    }

    const itemRequirements: ItemRequirement[] = [
      { type: "Sword", quantity: 6 },
      { type: "Hammer", quantity: 6 },
      { type: "Boots", quantity: 6 },
      { type: "Necklace", quantity: 6 },
      { type: "Ring", quantity: 6 },
      { type: "Armor", quantity: 6 },
      { type: "Medkit", quantity: 8 },
    ];
    ItemDropper.dropItems(this.blackBoard.map, itemRequirements, this.state.droppedItems);
  }

  public restartMatch(): void {
    // 1. Dọn toàn bộ vật phẩm đang rơi trên bản đồ và spawn lại mới
    this.state.droppedItems.forEach((item) => {
      this.blackBoard.map.getCellbyPos(item.x, item.y)?.removeItemById(item.itemId);
    });
    this.state.droppedItems.clear();
    this.spawnInitialLoot();

    // 2. Reset toàn bộ Người chơi & 4 Bot về 3 mạng, 100 HP/STA, túi trống & vị trí ngẫu nhiên mới
    for (const player of this.blackBoard.playersdata) {
      const spawn = SpawnPositionHelper.getRandomSpawnPosition(this.blackBoard);
      player.resetForNewMatch(this.blackBoard, spawn.x, spawn.y);
    }

    this.broadcast("game:restarted", {
      message: "Đã khởi động lại trận đấu!",
    });
  }

  update(delta: number) {
    this.itemRespawner.update(delta);
    this.botManager.update(delta);
    this.updatePlayers(delta);
    this.blackBoard.activeObjsManager.update(this.blackBoard, delta);
  }

  onJoin(client: Client, _options: any) {
    console.log(`Client kết nối: ${client.sessionId}`);
    const slotId = this.blackBoard.playersdata.length;
    const playerdata = new Player(client, slotId, 0, this.inputs.get(client.sessionId));

    const spawn = SpawnPositionHelper.getRandomSpawnPosition(this.blackBoard);
    playerdata.playerstate.x = spawn.x;
    playerdata.playerstate.y = spawn.y;

    playerdata.instantiate(this.blackBoard.playersdata, this.blackBoard.players, client);
    this.blackBoard.map.getCellbyPos(spawn.x, spawn.y)?.player_id.push(playerdata.Id);
    playerdata.syncFullInventory();

    client.send("welcome", {
      message: `Chào mừng bạn vào game! (${this.botManager.getBots().length} Bot đã sẵn sàng)`,
      sessionId: client.sessionId,
      mapWidth: this.blackBoard.map.width,
      mapHeight: this.blackBoard.map.height,
    });
  }

  onLeave(client: Client, code: CloseCode) {
    console.log(client.sessionId, "left!", code);
    const idx = this.blackBoard.playersdata.findIndex((p) => p.client.sessionId === client.sessionId);
    if (idx === -1) return;

    const leaving = this.blackBoard.playersdata[idx];
    this.blackBoard.map
      .getCellbyPos(leaving.playerstate.x, leaving.playerstate.y)
      ?.removePlayerById(leaving.Id);

    this.blackBoard.playersdata.splice(idx, 1);

    const stateIdx = this.state.players.findIndex((p) => p.sessionId === client.sessionId);
    if (stateIdx !== -1) {
      this.state.players.splice(stateIdx, 1);
    }

    for (let i = 0; i < this.blackBoard.playersdata.length; i++) {
      const p = this.blackBoard.playersdata[i];
      if (p.Id !== i) {
        const cell = this.blackBoard.map.getCellbyPos(p.playerstate.x, p.playerstate.y);
        cell?.removePlayerById(p.Id);
        p.Id = i;
        p.client.userData = { slotId: i } satisfies SlotId;
        if (cell && !cell.player_id.includes(i)) {
          cell.player_id.push(i);
        }
      }
    }
  }

  onDispose() {
    console.log("room", this.roomId, "disposing...");
  }

  private updatePlayers(delta: number) {
    this.blackBoard.playersdata.forEach((p) => {
      p.update(this.blackBoard, delta);
    });
  }

  private setTickrate() {
    this.setFixedTimestep((ctx) => {
      this.update(ctx.dt);
    }, SERVER_TICK_RATE_HZ);
  }
}
