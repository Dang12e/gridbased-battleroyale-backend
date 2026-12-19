import { Client } from "colyseus";
import { BlackBoard } from "../../roomdata/BlackBoard.js";
import { BaseObject } from "./BaseObject.js";
import { ConeWave } from "./ConeWave.js";
import { Wave } from "./Wave.js";
import { Player } from "../Player.js";
import { da } from "zod/locales";

// Định nghĩa kiểu dữ liệu để map key an toàn (có gợi ý code khi gọi hàm)
export type ObjTypeKey = 'wave' | 'coneWave';

interface PoolEntry<T extends BaseObject<any>> {
    pool: T[];
    factory: () => T;
}

export class ActiveObjsManager {
    private activatedObjects: BaseObject<any>[] = [];
    
    // Kết hợp mảng pool và hàm tạo mới cho từng key
    private objPools = new Map<ObjTypeKey, PoolEntry<any>>([
        ['wave',     { pool: [], factory: () => new Wave("wave") }],
        ['coneWave', { pool: [], factory: () => new ConeWave("coneWave") }]
    ]);

    public update(blackBoard: BlackBoard, delta: number): void {
        for (let i = this.activatedObjects.length - 1; i >= 0; i--) {
            const obj = this.activatedObjects[i];

            if (!obj.isActive) {
                obj.onDestroyed(blackBoard);
                this.removeAt(i);
                continue; // BẮT BUỘC: Bỏ qua bước update bên dưới vì obj đã bị hủy
            }

            obj.update(blackBoard, delta);
        }
    }

    public spawn<TData>(object: BaseObject<any>, playerdata: Player, data: TData, blackBoard?: BlackBoard): void {
        object.setData(data);
        object.setOwner(playerdata);
        object.x = playerdata.playerstate.x;
        object.y = playerdata.playerstate.y;
        object.isActive = true;
        if (blackBoard) {
            object.onStarted(blackBoard);
        }
        this.activatedObjects.push(object);
    }

    public removeAt(index: number): void {
        const lastIndex = this.activatedObjects.length - 1;
        if (index < 0 || index > lastIndex) return;

        const target = this.activatedObjects[index];

        if (index !== lastIndex) {
            this.activatedObjects[index] = this.activatedObjects[lastIndex];
        }
        this.activatedObjects.pop();

        // Tự động trả object về đúng pool của nó
        this.releaseToPool(target);
    }

    public destroy(object: BaseObject<any>): boolean {
        const index = this.activatedObjects.indexOf(object);
        if (index === -1) return false;

        this.removeAt(index);
        return true;
    }

    public acquireObj<TObject extends BaseObject<any>>(typeKey: ObjTypeKey): TObject {
        const entry = this.objPools.get(typeKey);
        if (!entry) {
            throw new Error(`Unknown object pool key: ${typeKey}`);
        }

        const obj = entry.pool.length > 0 
            ? (entry.pool.pop() as TObject) 
            : (entry.factory() as TObject);

        return obj;
    }

    private releaseToPool(obj: BaseObject<any>): void {
        if (!obj.typeKey) return;
        const entry = this.objPools.get(obj.typeKey as ObjTypeKey);
        if (entry) {
            entry.pool.push(obj);
        }
    }
}