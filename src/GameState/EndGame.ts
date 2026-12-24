import { GameState } from "./GameStatemachine.js";

export class EndGame extends GameState{
    private isFinished:Isdone;
    public update(delta: number): void {
        if(this.isFinished.value)
        {
            //shutdown room
        }
    }
    public enter(): void {
        this.isFinished.value=false;
       this.blackBoard.matchRecords.flush(this.isFinished);
    }
    public exit(): void {
        
    }

}
export interface Isdone{
    value:boolean
}