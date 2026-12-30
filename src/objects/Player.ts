import { ArraySchema, MapSchema } from "@colyseus/schema";
import { ItemState, nullItemState } from "../rooms/schema/ItemState.js";
import { InventoryEnum } from "../Enums/InventoryEnum.js";
import { PlayerState, StateCode } from "../rooms/schema/PlayerState.js";
import { Client } from "colyseus";
import { CommandRegistery } from "../commands/CommandRegistery.js";
import { BlackBoard } from "../roomdata/BlackBoard.js";
import { Context, StateMachine } from "./StateMachine.ts/StateMachine.js";
import { IdleState } from "./StateMachine.ts/IdleState.js";
import { MyRoom } from "../rooms/MyRoom.js";
import { DeathState } from "./StateMachine.ts/DeathState.js";


type PlayerInputStream = ReturnType<MyRoom["inputs"]["get"]>;
export class Player {
    public playerstate: PlayerState = new PlayerState();
    private stateMachine: StateMachine | null = null;
    public attributes: PlayerAttributes;
    public gridPos: GridPos = { x: 0, y: 0 };

    constructor(
        public client:Client,
        public Id: number,
        ap: number,
        public inputStream:PlayerInputStream,
        public pendingCommand:TempCommand<any>|undefined=undefined,
        gear:IGear={data:nullItemState,index:-1},
        modifiers: Array<number> = new Array<number>(0, 0, 0, 0),
        dlEvent: number = -1,
        inventory: Array<ItemState> = new Array<ItemState>(...Array.from({ length: InventoryEnum.length }, () => new ItemState()))
    ) {
        this.playerstate.modifiers.push(...modifiers);
        this.attributes = { ap, gear, dlEvent, inventory };
    }

    public updateInventory(index:InventoryEnum)
    {
        const item=this.attributes.inventory[index]
        this.client.send("inventory:change",{index:index,item:item});
       
    }


    public instantiate(playersdata: Array<Player>, players: ArraySchema<PlayerState>, client :Client) {
        this.playerstate.sessionId=this.client.sessionId;
        this.playerstate.name=client.userData.fullname;
        playersdata.push(this);
        players.push(this.playerstate);
        client.userData.slotId= this.Id;
        
    }

    public update(blackBoard: BlackBoard,delta:number)
    {
        const stateMachine=this.getStateMachine(blackBoard);
        stateMachine.getContext().input=this.inputStream.latest;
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
        if(this.playerstate.state!=StateCode.death)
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
                input:undefined,
                selectedSlot:-1,
                selectedDir:{x:0,y:0},
                selectedItem:nullItemState,
                timeline:undefined,
                itemActivated:false
                
            };
            this.stateMachine=new StateMachine(idleState,idleState,context);
        }
        return this.stateMachine;
    }
    public onEliminated()
    {
        this.stateMachine.changeState(DeathState.instance);
    }
    public rebindConnection(client: Client, inputStream: PlayerInputStream) {
    this.client = client;
    this.inputStream = inputStream;
  }
}

export interface PlayerAttributes {
    ap: number;
    gear: IGear;
    dlEvent: number;
    inventory: Array<ItemState>;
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
export interface GridPos{
    x:number,
    y:number
}
