import { BlackBoard } from "../roomdata/BlackBoard.js";
import { Player } from "../objects/Player.js";
import { BotClient } from "./BotClient.js";
import { BotAI } from "./BotAI.js";
import { SpawnPositionHelper } from "../helpers/SpawnPositionHelper.js";

/**
 * Quản lý vòng đời & cập nhật toàn bộ Bot AI trong phòng chơi.
 */
export class BotManager {
  private readonly bots: BotAI[] = [];

  constructor(private readonly blackBoard: BlackBoard) {}

  public spawnBots(count = 4): void {
    for (let i = 0; i < count; i++) {
      const botNumber = this.bots.length + 1;
      const sessionId = `bot_${botNumber}`;
      const botClient = new BotClient(sessionId);
      const slotId = this.blackBoard.playersdata.length;

      const player = new Player(botClient.asClient(), slotId, 0, undefined);
      player.playerstate.name = `Bot ${botNumber}`;

      const spawn = SpawnPositionHelper.getRandomSpawnPosition(this.blackBoard);
      player.playerstate.x = spawn.x;
      player.playerstate.y = spawn.y;

      player.instantiate(this.blackBoard.playersdata, this.blackBoard.players, botClient.asClient());
      this.blackBoard.map.getCellbyPos(spawn.x, spawn.y)?.player_id.push(player.Id);

      this.bots.push(new BotAI(player));
    }
  }

  public update(delta: number): void {
    for (const bot of this.bots) {
      bot.update(this.blackBoard, delta);
    }
  }

  public getBots(): readonly BotAI[] {
    return this.bots;
  }

  public static isBotSession(sessionId: string): boolean {
    return sessionId.startsWith("bot_");
  }
}
