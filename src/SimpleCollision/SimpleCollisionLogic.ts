import { Player } from "../objects/Player.js";
import { GameMap } from "../roomdata/GameMap.js";
import { PlayerState } from "../rooms/schema/PlayerState.js";

export class CollisionLogic
{
    public static movePlayerWithCollisionCheck(
        moveX:number,moveY:number,
        speed:number,
        player:PlayerState,
        playerdata:Player,
        map:GameMap,delta:number)
    {
        const {x,y}=this.normalize(moveX,moveY);
        const toX=x*speed*delta+player.x;
        const toY=y*speed*delta+player.y;
        const toCell=map.getCellbyPos(toX,toY);
        if(toCell && toCell.walkable)
        {
            const fromX=player.x;
            const fromY=player.y;
            player.x=toX;
            player.y=toY;
            map.updatePlayerCell(playerdata,fromX,fromY,toX,toY);
        }
    }

    private static normalize(x:number,y:number): {x:number;y:number}
  {
    const length=Math.hypot(x,y);
    if(length===0) return {x:0,y:0};
    return {x:x/length,y:y/length};
  }
}