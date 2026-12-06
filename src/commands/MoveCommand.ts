import { Client } from "colyseus";
import { Command } from "./Command.js";
import { Vector2Helper } from "../helpers/Vector2Helper.js";
import { StatsEnum } from "../Enums/StatsEnum.js";
import { DurabilityHandler } from "../objects/DurabilityHandler.js";
import { DLEventEnum } from "../Enums/DLEventEnum.js";
import { DefaultPlayerStats } from "../rooms/schema/PlayerState.js";
import { BlackBoard } from "../roomdata/BlackBoard.js";
import { MoveState } from "../objects/StateMachine.ts/MoveState.js";

export class MoveCommand extends Command<Movepayload>
{
    public execute(client: Client, blackBoard: BlackBoard, payload: Movepayload): void {
      const map=blackBoard.map;
      const playerdata=blackBoard.playersdata[client.userData.slotId];
      const player=playerdata.getPlayerState();
      const targetCell=map.getCell(payload.x,payload.y);
      const speedModifier=playerdata.getModifiers()[StatsEnum.speed];
      if(
        targetCell&&
        Vector2Helper.isInRange(player.x,player.y,payload.x,payload.y,DefaultPlayerStats.stats[StatsEnum.speed]+speedModifier)
      )
      {
        if(targetCell.player_id!==null&&targetCell.player_id!==playerdata.Id)
        {
          client.send("movement invalid");
          return;
        }
        const stateMachine=playerdata.getStateMachine(blackBoard);
        stateMachine.changeState(new MoveState(),{
          ...stateMachine.getContext(),
          target:{x:payload.x,y:payload.y}
        });
      }
      else
      {
        client.send("movement invalid");
      }
    }
    
    
 
}
export class Movepayload{
   constructor(public x:number,public y:number)
   {

   }
}