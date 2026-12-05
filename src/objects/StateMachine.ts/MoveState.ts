import { Context, State, StateMachine } from "./StateMachine.js";

export class MoveState extends State{
    public Update(context: Context,stateMachine:StateMachine): void {
        const player= context.playerdata.playerstate;
        const target=context.target;
        const {x,y}=this.getNextStep4Dir(player.x,player.y,target.x,target.y);
        if(x==player.x,y==player.y) stateMachine.exitState();
        player.x=x;
        player.y=y;
        context.playerdata.client.send('move',{x,y});
    }
    public Enter(context: Context,stateMachine:StateMachine): void {
       context.playerdata.client.send('move_entered');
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