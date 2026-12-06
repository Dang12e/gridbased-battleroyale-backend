import { BlackBoard } from "../../roomdata/BlackBoard.js";
import { ItemState } from "../../rooms/schema/ItemState.js";
import { Player } from "../Player.js";


export class StateMachine{
    
    constructor(
        private currentState:State,
        private defaultState:State,
        private context: Context
    ){}

    public changeState(newState: State, context: Context = this.context)
    {
        this.currentState.Exit(this.context,this);
        this.context=context;
        this.currentState=newState;
        this.currentState.Enter(this.context,this);

    }
    public exitState()
    {
        this.currentState.Exit(this.context,this);
        this.currentState=this.defaultState;
        this.currentState.Enter(this.context,this);

    }
    public update()
    {
        this.currentState.Update(this.context,this);

    }

    public getContext(): Context
    {
        return this.context;
    }
}

export abstract class State{
  public abstract Update(context:Context,stateMachine: StateMachine):void;
  public abstract Enter(context: Context,stateMachine: StateMachine):void;
  public abstract Exit(context: Context,stateMachine: StateMachine):void;
}
export interface Context{
   target: Target
   playerdata:Player
   timer:number
   selectedItem:ItemState
   blackBoard:BlackBoard
   selectedSlotId:number
   
}
export interface Target{
    x:number;
    y:number;
}