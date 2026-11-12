import { RoomObjectVariable } from '@olympus/api';
import { describe, expect, it, vi } from 'vitest';
import { RoomEngine } from './RoomEngine';
import { RoomObjectModel } from './object';

vi.mock('./GetRoomEngine', () => ({ GetRoomEngine: () => null }));
vi.mock('./GetRoomManager', () => ({ GetRoomManager: () => null }));
vi.mock('./GetRoomMessageHandler', () => ({ GetRoomMessageHandler: () => ({ dispose: vi.fn() }) }));

const fixture = (roomObject: { model: RoomObjectModel } | null) =>
{
    const engine = Object.create(RoomEngine.prototype) as RoomEngine;

    Object.assign(engine, { _roomDatas: new Map(), getRoomOwnObject: () => roomObject });

    return engine;
};

describe('RoomEngine.updateRoomSurfaceStyle', () =>
{
    it('writes alpha and tint of floor and walls onto the room object model', () =>
    {
        const model = new RoomObjectModel();
        const engine = fixture({ model });

        expect(engine.updateRoomSurfaceStyle(57, { floorAlpha: 40, floorTint: -1, wallAlpha: 0, wallTint: 0x336699, backgroundColor: -1 })).toBe(true);

        expect(model.getValue(RoomObjectVariable.ROOM_FLOOR_ALPHA)).toBe(40);
        expect(model.getValue(RoomObjectVariable.ROOM_FLOOR_TINT)).toBe(-1);
        expect(model.getValue(RoomObjectVariable.ROOM_WALL_ALPHA)).toBe(0);
        expect(model.getValue(RoomObjectVariable.ROOM_WALL_TINT)).toBe(0x336699);
    });

    it('parks the style in RoomData until the room object exists', () =>
    {
        const engine = fixture(null);
        const style = { floorAlpha: 100, floorTint: 0xFF0000, wallAlpha: 100, wallTint: -1, backgroundColor: 0x87CEEB };

        expect(engine.updateRoomSurfaceStyle(57, style)).toBe(true);
        expect((engine as any)._roomDatas.get(57).surfaceStyle).toEqual(style);
    });
});
