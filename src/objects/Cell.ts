

export class Cell {
  constructor(
     public row: number,
    public col:number,
    public walkable=true,
    public player_id: number[] = [],
    public itemIds: string[] = []
   
  ) {
    
  }

  removePlayerById(id: number): boolean {
    const index = this.player_id.indexOf(id);
    if (index === -1) return false;
    this.removePlayerAt(index);
    return true;
  }

  removeItemById(id: string): boolean {
    const index = this.itemIds.indexOf(id);
    if (index === -1) return false;
    this.removeItemAt(index);
    return true;
  }

  removePlayerAt(index: number): void {
    const lastIndex = this.player_id.length - 1;
    if (index < 0 || index > lastIndex) return;

    if (index !== lastIndex) {
      this.player_id[index] = this.player_id[lastIndex];
    }
    this.player_id.pop();
  }

  removeItemAt(index: number): void {
    const lastIndex = this.itemIds.length - 1;
    if (index < 0 || index > lastIndex) return;

    if (index !== lastIndex) {
      this.itemIds[index] = this.itemIds[lastIndex];
    }
    this.itemIds.pop();
  }
}