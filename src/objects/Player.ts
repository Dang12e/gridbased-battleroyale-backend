import { ArraySchema, MapSchema } from "@colyseus/schema";
import { ItemState, nullItemState } from "../rooms/schema/ItemState.js";
import { InventoryEnum } from "../Enums/InventoryEnum.js";
import { PlayerState } from "../rooms/schema/PlayerState.js";
import { Client } from "colyseus";
import { CommandRegistery } from "../commands/CommandRegistery.js";
import { BlackBoard } from "../roomdata/BlackBoard.js";
import { Context, StateMachine, Target } from "./StateMachine.ts/StateMachine.js";
import { IdleState } from "./StateMachine.ts/IdleState.js";



export class Player {
    public playerstate: PlayerState = new PlayerState();
    private stateMachine: StateMachine | null = null;

    constructor(
        public client:Client,
        public Id: number,
        private ap: number,
        public pendingCommand:TempCommand<any>|undefined=undefined,
        private gear:IGear={data:nullItemState,index:-1},
        private modifiers: Array<number> = new Array<number>(0, 0, 0, 0),
        private dlEvent: number = -1,
        private inventory: Array<ItemState> = new Array<ItemState>(...Array.from({ length: InventoryEnum.length }, () => new ItemState()))
    ) {}

    public updateInventory(index:InventoryEnum)
    {
        const item=this.inventory[index]
        this.client.send("inventorychange",{index:index,item:item});
        console.log("inventory change sent");
        console.log(item);
        
    }

    public pushInput(input: InputBuffer)
    {
        this.stateMachine.getContext().input=input;
    }

    public getAp(): number {
        return this.ap;
    }

    public setAp(ap: number): void {
        this.ap = ap;
    }

    public getModifiers(): Array<number> {
        return this.modifiers;
    }

    public setModifiers(modifiers: ArraySchema<number>): void {
        this.modifiers = modifiers;
    }

    public getDlEvents(): number {
        return this.dlEvent;
    }

    public setDlEvents(dlEvent: number): void {
        this.dlEvent = dlEvent;
    }

    public getInventory(): Array<ItemState> {
        return this.inventory;
    }

    public setInventory(inventory: Array<ItemState>): void {
        this.inventory = inventory;
    }

    public getPlayerState(): PlayerState {
        return this.playerstate;
    }

    public setPlayerState(playerstate: PlayerState): void {
        this.playerstate = playerstate;
    }

    public instantiate(playersdata: Array<Player>, players: ArraySchema<PlayerState>, client :Client) {
        playersdata.push(this);
        players.push(this.playerstate);
        client.userData={slotId: this.Id} satisfies SlotId;
        this.playerstate.sessionId=this.client.sessionId;
    }

    public getGear():IGear
    {
        return this.gear;
    }
    public setGear(item: IGear)
    {
        this.gear=item;
    }

    public update(blackBoard: BlackBoard,delta:number)
    {
        const stateMachine=this.getStateMachine(blackBoard);
        if(this.pendingCommand)
        { CommandRegistery.exacuteCommand(
            this.pendingCommand.command_id,
            this.client,
            blackBoard,
            this.pendingCommand.payload
        );
        
        this.pendingCommand=undefined;
    }
    stateMachine.update(delta);
    }

    public pushCommand<TPayload>(command:TempCommand<TPayload>)
    {
        this.pendingCommand=command;
    }
    

    public getStateMachine(blackBoard: BlackBoard): StateMachine
    {
        if(!this.stateMachine)
        {
            const idleState=IdleState.instance;
            const context: Context={
                playerdata:this,
                timer:0,
                blackBoard,
                input:{move_x:0,move_y:0,selectedSlot:-1,action:0,target:{x:0,y:0}},
                selectedSlot:-1,
                selectedTarget:{x:this.playerstate.x,y:this.playerstate.y},
                selectedItem:nullItemState,
                timeline:undefined,
                usedItem:false
            };
            this.stateMachine=new StateMachine(idleState,idleState,context);
        }
        return this.stateMachine;
    }
}

export interface IGear{
    data:ItemState,
    index:number
}

export interface SlotId{
    slotId: number;
}
export interface TempCommand<TPayload>{
    command_id:string,
    payload: TPayload
}
export interface InputBuffer{
    move_x:number,
    move_y:number,
    selectedSlot:number,
    action:number,
    target:Target
}




