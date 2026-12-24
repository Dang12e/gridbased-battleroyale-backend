import { CollisionGrid } from "../mapCollisionData/CollisionGrid.js";
import { Cell } from "../objects/Cell.js";
import { Player } from "../objects/Player.js";

export class GameMap {
    public width: number;
    public height: number;
    public grid: Cell[][];
    public widthBound:number;
    public heightBound:number;
    public cellsize:number;

    constructor(collisionGrid:CollisionGrid,cellsize:number=16) {
        if(!collisionGrid) throw Error('[GameMap] collisiongrid in constructor is null(check the blackboard)');
        this.width = collisionGrid.width;
        this.height = collisionGrid.height;
        this.grid = [];
        this.cellsize=cellsize;
        this.widthBound=collisionGrid.width*cellsize;
        this.heightBound=collisionGrid.height*cellsize;

        for (let y = 0; y < collisionGrid.height; y++) {
            this.grid[y] = [];
            for (let x = 0; x < collisionGrid.width; x++) {
                this.grid[y][x] = new Cell(y,x,!collisionGrid.grid[y][x]);
                
            }
        }
    }

    // Lấy thông tin ô an toàn (có kiểm tra biên bản đồ)
    public getCell(x: number, y: number): Cell | null {
        
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
            
            return null;
        }
        return this.grid[y][x];
    }
    public getCellbyPos(x: number, y: number): Cell | null {
        return this.getCell(Math.floor(x/this.cellsize), Math.floor(y/this.cellsize));
    }

    public updatePlayerCell(playerdata:Player, fromX: number, fromY: number, toX: number, toY: number): void {
        const fromCell = this.getCellbyPos(fromX, fromY);
        const toCell = this.getCellbyPos(toX, toY);
        playerdata.gridPos = {
            x: Math.floor(toX / this.cellsize),
            y: Math.floor(toY / this.cellsize),
        };
        
        if (fromCell === toCell) {
            if (toCell && !toCell.player_id.includes(playerdata.Id)) {
                toCell.player_id.push(playerdata.Id);
                
            }
            return;
        }

        fromCell?.removePlayerById(playerdata.Id);
        if (toCell && !toCell.player_id.includes(playerdata.Id)) {
            toCell.player_id.push(playerdata.Id);
        }
      
    }
}