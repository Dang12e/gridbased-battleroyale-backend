import { Context, State, StateMachine } from "./StateMachine.js";
import { DurabilityHandler } from "../DurabilityHandler.js";
import { DLEventEnum } from "../../Enums/DLEventEnum.js";

export class MoveState extends State{
    public Update(context: Context,stateMachine:StateMachine): void {
        if(--context.timer>0) return;
        const player= context.playerdata.playerstate;
        const target=context.target;
        if(player.x===target.x&&player.y===target.y)
        {
            stateMachine.exitState();
            return;
        }
        const {x,y}=this.getNextStep4Dir(player.x,player.y,target.x,target.y);
         console.log(`old pos: x${player.x}, y: ${player.y}`);
        console.log(`new pos: x${x}, y: ${y}`);
        const targetCell=context.blackBoard.map.getCell(x,y);
        if(!targetCell||(targetCell.player_id!==null&&targetCell.player_id!==context.playerdata.Id))
        {
            context.playerdata.client.send("movement invalid");
            stateMachine.exitState();
            return;
        }
        const currentCell=context.blackBoard.map.getCell(player.x,player.y);
        if(currentCell?.player_id===context.playerdata.Id) currentCell.player_id=null;
        player.x=x;
        player.y=y;
        targetCell.player_id=context.playerdata.Id;
        context.playerdata.client.send('move',{x,y});
        DurabilityHandler.handleGearDurability(DLEventEnum.move,context.playerdata);
        context.timer=3;
        if(x===target.x&&y===target.y) stateMachine.exitState();
    }
    public Enter(context: Context,stateMachine:StateMachine): void {
       context.playerdata.client.send('move_entered');
       context.timer=3;
    }
    public Exit(context: Context,stateMachine:StateMachine): void {
        context.playerdata.client.send('move_exited');
    }

    public getNextStep4Dir(x1: number, y1: number, x2: number, y2: number): { x: number, y: number } {
    const dx = x2 - x1;
    const dy = y2 - y1;

    if (dx === 0 && dy === 0) return { x: x1, y: y1 };

    
    if (Math.abs(dx) >= Math.abs(dy)) {
        return { x: x1 + Math.sign(dx), y: y1 };
    } else {
        return { x: x1, y: y1 + Math.sign(dy) };
    }
}
   
    
}