import { BlackBoard } from "../roomdata/BlackBoard.js";

export class GameStatemachine {
    private currentState: GameState | undefined;
    private readonly gameStates = new Map<number, GameState>();

    public register(statecode: number, state: GameState): void {
        if (this.gameStates.has(statecode)) {
            throw new Error(`[GameStateMachine] state code already registered: ${statecode}`);
        }
        this.gameStates.set(statecode, state);
    }

    public start(statecode: number): void {
        if (this.currentState) {
            throw new Error("[GameStateMachine] already started");
        }
        this.change(statecode);
    }

    public update(delta: number): void {
        if (!this.currentState) {
            throw new Error("[GameStateMachine] cannot update before starting");
        }
        this.currentState.update(delta);
    }

    public change(statecode: number): void {
        const nextState = this.gameStates.get(statecode);
        if (!nextState) {
            throw new Error("[GameStateMachine] there is no state with code: " + statecode);
        }
        if (nextState === this.currentState) {
            return;
        }

        this.currentState?.exit();
        this.currentState = nextState;
        this.currentState.enter();
    }
}

export abstract class GameState {
    constructor(
        protected readonly statemachine: GameStatemachine,
        protected readonly statecode: number,
        protected readonly blackBoard: BlackBoard
    ) {}

    public abstract update(delta: number): void;
    public abstract enter(): void;
    public abstract exit(): void;
}
