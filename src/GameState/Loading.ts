import { Client } from "colyseus";
import { BlackBoard } from "../roomdata/BlackBoard.js";
import { ItemDropper, ItemRequirement } from "../objects/ItemsDropper.js";
import { Player } from "../objects/Player.js";
import { ItemCode } from "../items/ItemLogicRegistery.js";
import { SafeZoneLogic } from "../objects/Safezone/Safezonelogic.js";
import { GameState, GameStatemachine } from "./GameStatemachine.js";
import { StateCode } from "../rooms/schema/PlayerState.js";
import { GameStateCode } from "../rooms/schema/MyRoomState.js";
import { Cell } from "../objects/Cell.js";

import { UniqueIdGenerator } from "../helpers/UniqueIdGenerator.js";

export class Loading extends GameState {
    private loaded = false;
   
    constructor(
        statemachine: GameStatemachine,
        statecode: number,
        blackBoard: BlackBoard
    ) {
        super(statemachine, statecode, blackBoard);
    }

    public update(delta: number): void {
       if(this.loaded)
       {
        this.statemachine.change(GameStateCode.COUNT_DOWN);
       }
    }

    public enter(): void {
        this.blackBoard.room.state.gamestate = this.statecode;
        if (this.loaded) {
            return;
        }

        

        const itemRequirements: ItemRequirement[] = [
            {type: ItemCode.armor, quantity: 4 },
            {type: ItemCode.sword, quantity: 3 },
            {type: ItemCode.medkit, quantity: 2 },
            {type:ItemCode.hammer,quantity:3},
            {type:ItemCode.axe,quantity:4},
        ];
        ItemDropper.dropItems(
            this.blackBoard.map,
            itemRequirements,
            this.blackBoard.droppedItems
        );

        
        const clients = this.blackBoard.room.clients;
        const spawnCells = this.blackBoard.map.grid.flatMap((row) =>
            row.filter((cell) => cell.walkable && cell.player_id.length === 0)
        );
        if (spawnCells.length < clients.length) {
            throw new Error(
                `[Loading] Not enough walkable cells to spawn ${clients.length} players.`
            );
        }

        clients.forEach((client) => this.initializePlayer(client, spawnCells));
        this.loaded = true;
        console.log('gamestate:loading');
        
    }

    public exit(): void {
        this.blackBoard.broadcast('matchmaking success',{});
    }

    private initializePlayer(client: Client, spawnCells: Cell[]): void {
        const spawnIndex = Math.floor(Math.random() * spawnCells.length);
        const [spawnCell] = spawnCells.splice(spawnIndex, 1);
        if (!spawnCell) {
            throw new Error("[Loading] No walkable spawn cell is available.");
        }

        const player = new Player(
            client,
            this.blackBoard.playersdata.length,
            0,
            this.blackBoard.inputs.get(client.sessionId)
        );
        player.playerstate.x = spawnCell.col * this.blackBoard.map.cellsize + this.blackBoard.map.cellsize / 2;
        player.playerstate.y = spawnCell.row * this.blackBoard.map.cellsize + this.blackBoard.map.cellsize / 2;
        player.gridPos = {
            x: spawnCell.col,
            y: spawnCell.row,
        };
        player.instantiate(this.blackBoard.playersdata, this.blackBoard.players, client);
        console.log(client.userData.fullname);
        this.blackBoard.matchRecords.createRecord(client.auth.id,client.userData.fullname);
        
        spawnCell.player_id.push(player.Id);
        this.blackBoard.room.state.alive++;
    }
}
