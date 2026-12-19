import { Context, State, StateMachine } from "./StateMachine.js";

export class DeathState extends State {
  public static readonly instance = new DeathState(2);

  public handleTransition(_context: Context, _stateMachine: StateMachine): void {}

  public Update(_context: Context, _stateMachine: StateMachine, _delta: number): void {}

  public Enter(context: Context, _stateMachine: StateMachine): void {
    context.playerdata.playerstate.actionState = "death";
    context.playerdata.client.send("state_entered:death");
  }

  public Exit(context: Context, _stateMachine: StateMachine): void {
    context.playerdata.client.send("state_exited:death");
  }
}
