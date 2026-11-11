import { afterEach, describe, expect, it, vi } from 'vitest';
import { RoomEngine } from './RoomEngine';
import { RoomPlane } from './object/visualization/room/RoomPlane';

vi.mock('./GetRoomEngine', () => ({ GetRoomEngine: () => null }));
vi.mock('./GetRoomManager', () => ({ GetRoomManager: () => null }));
vi.mock('./GetRoomMessageHandler', () => ({ GetRoomMessageHandler: () => ({ dispose: vi.fn() }) }));

const config = new Map<string, string>();

vi.mock('@olympus/configuration', () => ({
    GetConfiguration: () => ({
        getValue: <T>(key: string, fallback: T) => (config.has(key) ? (config.get(key) as unknown as T) : fallback)
    })
}));

afterEach(() => config.clear());

describe('RoomEngine default surfaces', () =>
{
    it('turns Arcturus "no paint" into the hotel default flat colours', () =>
    {
        expect(RoomEngine.resolveFloorType('0.0')).toBe('#D9D6CF');
        expect(RoomEngine.resolveWallType('0.0')).toBe('#EEF0F3');
        expect(RoomEngine.resolveFloorType(null)).toBe('#D9D6CF');
    });

    it('keeps a chosen paint untouched', () =>
    {
        expect(RoomEngine.resolveFloorType('111')).toBe('111');
        expect(RoomEngine.resolveWallType('201')).toBe('201');
    });

    it('reads the defaults from renderer-config.json', () =>
    {
        config.set('room.default.floor', '111');
        config.set('room.default.wall', '#123456');

        expect(RoomEngine.resolveFloorType('0.0')).toBe('111');
        expect(RoomEngine.resolveWallType('0.0')).toBe('#123456');
    });
});

describe('RoomPlane flat colour plane ids', () =>
{
    it('reads a #rrggbb plane id as a tint over the default material', () =>
    {
        expect(RoomPlane.parseFlatColorId('#D9D6CF')).toBe(0xD9D6CF);
        expect(RoomPlane.parseFlatColorId('#eef0f3')).toBe(0xEEF0F3);
    });

    it('leaves every catalogue plane id alone', () =>
    {
        expect(RoomPlane.parseFlatColorId('111')).toBeNull();
        expect(RoomPlane.parseFlatColorId('0.0')).toBeNull();
        expect(RoomPlane.parseFlatColorId('#fff')).toBeNull();
        expect(RoomPlane.parseFlatColorId('')).toBeNull();
        expect(RoomPlane.parseFlatColorId(null)).toBeNull();
    });
});
