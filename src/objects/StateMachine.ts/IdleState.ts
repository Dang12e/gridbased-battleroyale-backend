import { Context, State, StateMachine } from "./StateMachine.js";

export class IdleState extends State{
    public Update(context: Context, stateMachine: StateMachine): void {}
    public Enter(context: Context, stateMachine: StateMachine): void {}
    public Exit(context: Context, stateMachine: StateMachine): void {}
}
