import { BlackBoard } from "../../roomdata/BlackBoard.js";
import { ItemState } from "../../rooms/schema/ItemState.js";
import { Player } from "../Player.js";
import { Timeline } from "../../items/BaseItemLogic.js";
import type { PlayerInputType } from "../../rooms/schema/PlayerInput.js";



export class StateMachine{
    
    constructor(
        private currentState:State,
        private defaultState:State,
        private context: Context
    ){}

    public changeState(newState: State, context: Context = this.context,override:boolean=true)
    {
        if(this.currentState!=newState || override)
        {
            this.currentState.Exit(this.context,this);
            this.context=context;
            this.currentState=newState;
            this.currentState.Enter(this.context,this);
        }
        else{
            this.context=context;
        }
        

    }
    public exitState()
    {
        this.currentState.Exit(this.context,this);
        this.currentState=this.defaultState;
        this.currentState.Enter(this.context,this);

    }
    public update(delta:number)
    {
        this.currentState.handleTransition(this.context,this);
        this.currentState.Update(this.context,this,delta);

    }

    public getContext(): Context
    {
        return this.context;
    }
   
}

export abstract class State{
  constructor(public priority: number){}
  protected normalize(x:number,y:number): {x:number;y:number}
  {
    const length=Math.hypot(x,y);
    if(length===0) return {x:0,y:0};
    return {x:x/length,y:y/length};
  }
  public abstract handleTransition(context:Context,stateMachine:StateMachine):void;
  public abstract Update(context:Context,stateMachine: StateMachine,delta:number):void;
  public abstract Enter(context: Context,stateMachine: StateMachine):void;
  public abstract Exit(context: Context,stateMachine: StateMachine):void;
}
export interface Context{
   
   playerdata:Player
   timer:number
   blackBoard:BlackBoard
   input:PlayerInputType
   selectedSlot:number
   selectedDir:Target
   selectedItem:ItemState
   timeline:Timeline
   itemActivated:boolean
}
export interface Target{
    x:number;
    y:number;
}