

export class StateMachine{
    
    constructor(
        private currentState:State,
        private defaultState:State,
        private context: Context
    ){}

    public changeState(newState: State)
    {
        this.currentState.Exit(this.context);
        this.currentState=newState;
        this.currentState.Enter(this.context);

    }
}

export abstract class State{
  public abstract Enter(context:Context):void;
  public abstract Enter(context: Context):void;
  public abstract Exit(context: Context):void;
}
export interface Context{
   target: Target
   
}
export interface Target{
    x:number;
    y:number;
}