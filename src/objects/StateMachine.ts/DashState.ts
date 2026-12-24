import { StatsEnum } from "../../Enums/StatsEnum.js";
import { DefaultPlayerStats, PlayerState, speedModifier, StateCode, timming } from "../../rooms/schema/PlayerState.js";
import { Context, State, StateMachine } from "./StateMachine.js";
import { PlayerInputType } from "../../rooms/schema/PlayerInput.js";
import { StaminaSettings } from "../../rooms/schema/PlayerState.js";
import { ItemCode } from "../../items/ItemLogicRegistery.js";
import { Player } from "../Player.js";
import { CollisionLogic } from "../../SimpleCollision/SimpleCollisionLogic.js";

export class DashState extends State{
    public static readonly instance=new DashState(1);
    public handleTransition(context: Context, stateMachine: StateMachine): void {
        
    }
    public Update(context: Context, stateMachine: StateMachine, delta: number): void {
        const input=context.input;
        const moveX=input.moveX;
        const moveY=input.moveY;
        const playerdata=context.playerdata;
        const playerstate=playerdata.playerstate;
        this.handledir(playerstate,moveX);
        const speed=(DefaultPlayerStats.stats[StatsEnum.speed]+playerstate.modifiers[StatsEnum.speed])*speedModifier.dash;
        CollisionLogic.movePlayerWithCollisionCheck(moveX,moveY,speed,playerstate,playerdata,context.blackBoard.map,delta);
        context.timer-=delta;
        if(context.timer<=0)
        {
            stateMachine.exitState();
        }
    }
    public Enter(context: Context, stateMachine: StateMachine): void {
        context.playerdata.playerstate.stamina -= StaminaSettings.rollCost;
        context.playerdata.playerstate.state=StateCode.dash;
        context.playerdata.playerstate.itemcode=ItemCode.none;
        context.playerdata.playerstate.stateTimer=timming.dash;
        context.timer=timming.dash;
        
    }
    public Exit(context: Context, stateMachine: StateMachine): void {
        
    }
    private movePlayer(context: Context, speed:number, delta:number,input:PlayerInputType)
    {
        const player = context.playerdata.playerstate;
        const fromX = player.x;
        const fromY = player.y;
        const direction=this.normalize(input.moveX,input.moveY);
        player.x += direction.x*speed*delta;
        player.y += direction.y*speed*delta;
        context.blackBoard.map.updatePlayerCell(context.playerdata, fromX, fromY, player.x, player.y);
    }
   
    private handledir(playerstate:PlayerState,moveX:number)
    {
        if(moveX>0) playerstate.dir=false;
        else if(moveX<0) playerstate.dir=true;
    }
    
}