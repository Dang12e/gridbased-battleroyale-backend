import { validate } from "colyseus";
import { BlackBoard } from "../roomdata/BlackBoard.js";
import { GlobalMessages } from "./schema/Messageschema.js";
import { CombatExecutor } from "../helpers/CombatExecutor.js";
import { SpawnPositionHelper } from "../helpers/SpawnPositionHelper.js";

export class MyRoomMessages {
  constructor(private readonly getBlackBoard: () => BlackBoard) {}

  readonly messages = {
    drop: validate(GlobalMessages.index, (client, index) => {
      const player = this.getBlackBoard().getPlayerBySessionId(client.sessionId);
      if (!player || !player.isAlive()) return;
      player.pushCommand({
        command_id: "drop",
        payload: index.index,
      });
      client.send("drop_command_queued");
    }),

    pickup: validate(GlobalMessages.pickup, (client, pickup) => {
      const player = this.getBlackBoard().getPlayerBySessionId(client.sessionId);
      if (!player || !player.isAlive()) return;
      player.pushCommand({
        command_id: "pickup",
        payload: { index: pickup.index, itemId: pickup.id },
      });
      client.send("pickup_command_queued");
    }),

    swap: validate(GlobalMessages.swap, (client, payload) => {
      const player = this.getBlackBoard().getPlayerBySessionId(client.sessionId);
      if (!player || !player.isAlive()) return;
      player.pushCommand({
        command_id: "swap",
        payload: { fromIndex: payload.fromIndex, toIndex: payload.toIndex },
      });
    }),

    use_item: validate(GlobalMessages.useItem, (client, payload) => {
      const blackBoard = this.getBlackBoard();
      const player = blackBoard.getPlayerBySessionId(client.sessionId);
      if (!player || !player.isAlive()) return;
      CombatExecutor.executeUseConsumable(blackBoard, player, payload.index);
    }),

    attack: validate(GlobalMessages.attack, (client, payload) => {
      const blackBoard = this.getBlackBoard();
      const attacker = blackBoard.getPlayerBySessionId(client.sessionId);
      if (!attacker || !attacker.isAlive()) return;
      CombatExecutor.executeAttack(
        blackBoard,
        attacker,
        payload.dirX,
        payload.dirY,
        payload.selectedSlot
      );
    }),

    respawn: (client: { sessionId: string; send: (type: string, payload?: any) => void }) => {
      const blackBoard = this.getBlackBoard();
      const player = blackBoard.getPlayerBySessionId(client.sessionId);
      if (!player || player.isAlive()) return;

      if (!player.canRespawn()) {
        client.send("error", { message: "Bạn đã hết 3 mạng và bị loại!" });
        return;
      }

      const spawn = SpawnPositionHelper.getRandomSpawnPosition(blackBoard);
      if (player.respawn(blackBoard, spawn.x, spawn.y)) {
        blackBoard.broadcast("player:respawned", {
          sessionId: client.sessionId,
          x: spawn.x,
          y: spawn.y,
          livesRemaining: player.playerstate.lives,
        });
      }
    },

    restart_game: (_client: { sessionId: string }) => {
      this.getBlackBoard().onRestartMatch?.();
    },
  };
}
