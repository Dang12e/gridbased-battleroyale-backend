import { Isdone } from '../MatchDataRecord/MatchRecord.js';
import { GameState } from './GameStatemachine.js';
import { StateCode } from '../rooms/schema/PlayerState.js';


export class EndGame extends GameState {
  private isFinished: Isdone = { value: false };
  private hasShutdown = false;

  public enter(): void {
    this.isFinished.value = false;
    this.hasShutdown = false;

    if (!this.blackBoard.winner) {
      const survivor = this.blackBoard.playersdata.find(
        (player) => player.playerstate.state !== StateCode.death
      );
      if (survivor) {
        this.blackBoard.winner = survivor;
        const record = this.blackBoard.matchRecords.getRecord(
          survivor.client.userData.slotId
        );
        if (record) {
          record.isWinner = true;
          record.placement = 1;
        }
      }
    }

    this.blackBoard.matchRecords
      .flush(this.isFinished, {
        status: 'finished',
        onError: (err) => {
          console.error('[EndGame] Flush match records failed:', err);
        },
      })
      .catch(() => {
        console.log('Đã có lỗi xảy ra khi ghi lại kết dữ liệu trận đấu ');
        
      });
  }

  public update(_delta: number): void {
    if (this.isFinished.value && !this.hasShutdown) {
      this.hasShutdown = true;
      // shutdown room
    }
  }

  public exit(): void {}
}