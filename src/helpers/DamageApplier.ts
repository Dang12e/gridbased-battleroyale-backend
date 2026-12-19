import { DLEventEnum } from "../Enums/DLEventEnum.js";
import { DurabilityHandler } from "../objects/DurabilityHandler.js";
import { Player } from "../objects/Player.js";
import { BlackBoard } from "../roomdata/BlackBoard.js";

export class DamageApplier {
  public static takeDamage(
    playerdata: Player,
    damagepoint: number,
    numberofhit: number,
    blackBoard?: BlackBoard,
    attackerSessionId?: string
  ): number {
    if (!playerdata.isAlive()) return 0;

    const rawDamage = damagepoint * numberofhit;
    const finalDamage = playerdata.applyDamage(rawDamage);
    const playerstate = playerdata.playerstate;

    DurabilityHandler.handleGearDurability(DLEventEnum.onHit, playerdata);
    playerdata.client.send("gun shot", {
      damage: finalDamage,
      hp: playerstate.hp,
      maxHp: playerdata.getMaxHp(),
      attackerSessionId,
    });

    blackBoard?.broadcast("player:damaged", {
      sessionId: playerstate.sessionId,
      attackerSessionId,
      damage: finalDamage,
      hp: playerstate.hp,
      maxHp: playerdata.getMaxHp(),
    });

    if (playerstate.hp <= 0) {
      if (blackBoard) {
        playerdata.handleDeath(blackBoard);
      }
      playerdata.client.send("eliminated!", {
        attackerSessionId,
        livesRemaining: playerstate.lives,
      });
      blackBoard?.broadcast("player:died", {
        sessionId: playerstate.sessionId,
        attackerSessionId,
        livesRemaining: playerstate.lives,
      });
    }

    return finalDamage;
  }
}
