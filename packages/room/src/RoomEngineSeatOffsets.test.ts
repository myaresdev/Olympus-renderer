import { RoomObjectCategory, RoomObjectVariable } from '@olympus/api';
import { describe, expect, it, vi } from 'vitest';
import { RoomEngine } from './RoomEngine';
import { ObjectAvatarAttachUpdateMessage } from './messages';
import { RoomObjectModel } from './object';

vi.mock('./GetRoomEngine', () => ({ GetRoomEngine: () => null }));
vi.mock('./GetRoomManager', () => ({ GetRoomManager: () => null }));
vi.mock('./GetRoomMessageHandler', () => ({ GetRoomMessageHandler: () => ({ dispose: vi.fn() }) }));

const ROOM = 59;

const thing = (id: number, type: string, x: number, y: number, degrees: number, values: { [key: string]: unknown } = {}) =>
{
    const model = new RoomObjectModel();

    for(const [ key, value ] of Object.entries(values)) model.setValue(key, value);

    return {
        id,
        type,
        model,
        location: { x, y, z: 0 },
        direction: { x: degrees, y: 0, z: 0 },
        getLocation() { return this.location; },
        getDirection() { return this.direction; },
        processUpdateMessage: vi.fn()
    };
};

const car = (degrees: number, values: { [key: string]: unknown } = {}) => thing(1030, 'gwagon_g63_v4', 7, 9, degrees, {
    [RoomObjectVariable.FURNITURE_SIZE_X]: 2,
    [RoomObjectVariable.FURNITURE_SIZE_Y]: 5,
    [RoomObjectVariable.FURNITURE_SEAT_OFFSETS]: { 0: { x: 0, y: 25 }, 270: { x: 25, y: 0 } },
    ...values
});

const avatar = (x: number, y: number) => thing(1, 'user', x, y, 0);

const fixture = (floor: ReturnType<typeof thing>[], units: ReturnType<typeof thing>[], seats: string[] = [ 'gwagon_g63_v4' ]) =>
{
    const engine = Object.create(RoomEngine.prototype) as RoomEngine;

    Object.assign(engine, {
        _sessionDataManager: { getFloorItemDataByName: (name: string) => (seats.includes(name) ? { canSitOn: true, canLayOn: false, tileSizeX: 2, tileSizeY: 1 } : null) },
        getRoomObjects: (roomId: number, category: number) => ((roomId !== ROOM) ? [] : ((category === RoomObjectCategory.FLOOR) ? floor : units)),
        getRoomObjectFloor: (roomId: number, id: number) => (floor.find(object => (object.id === id)) || null)
    });

    return engine;
};

const offsetOf = (user: ReturnType<typeof thing>) => ({
    x: (user.model.getValue<number>(RoomObjectVariable.FIGURE_CUSTOM_OFFSET_X) || 0),
    y: (user.model.getValue<number>(RoomObjectVariable.FIGURE_CUSTOM_OFFSET_Y) || 0)
});

describe('RoomEngine seat offsets declared by the asset', () =>
{
    it('furni at 0 degrees: whoever is on one of its 2 x 5 tiles takes the offset for 0', () =>
    {
        const inside = avatar(8, 11);
        const outside = avatar(9, 11);
        const engine = fixture([ car(0) ], [ inside, outside ]);

        (engine as any).syncSeatOffsets(ROOM);

        expect(offsetOf(inside)).toEqual({ x: 0, y: 25 });
        expect(offsetOf(outside)).toEqual({ x: 0, y: 0 });
    });

    it('furni at 270 degrees: the footprint is 5 x 2 and the offset is the one for 270', () =>
    {
        const inside = avatar(9, 10);
        const underOldFootprint = avatar(7, 12);
        const engine = fixture([ car(270) ], [ inside, underOldFootprint ]);

        (engine as any).syncSeatOffsets(ROOM);

        expect(offsetOf(inside)).toEqual({ x: 25, y: 0 });
        expect(offsetOf(underOldFootprint)).toEqual({ x: 0, y: 0 });
    });

    it('furni at 90 or 180 degrees: nothing declared, the avatar stays on the centre of its tile', () =>
    {
        for(const degrees of [ 90, 180 ])
        {
            const user = avatar(8, 10);
            const engine = fixture([ car(degrees) ], [ user ]);

            (engine as any).syncSeatOffsets(ROOM);

            expect(offsetOf(user)).toEqual({ x: 0, y: 0 });
        }
    });

    it('furni on a diagonal: the driver on the origin tile stays on the centre of the tile, whatever the quarter turns declare', () =>
    {
        for(const degrees of [ 45, 135, 225, 315 ])
        {
            const user = avatar(7, 9);
            const engine = fixture([ car(degrees) ], [ user ]);

            (engine as any).syncSeatOffsets(ROOM);

            expect(offsetOf(user)).toEqual({ x: 0, y: 0 });
        }
    });

    it('leaving the furni clears the offset', () =>
    {
        const user = avatar(8, 11);
        const engine = fixture([ car(0) ], [ user ]);

        (engine as any).syncSeatOffsets(ROOM);
        user.location = { x: 9, y: 11, z: 0 };
        (engine as any).syncSeatOffset(ROOM, user);

        expect(offsetOf(user)).toEqual({ x: 0, y: 0 });
    });

    it('turning the furni moves the sitters at once, before the rotation bounce reaches the object', () =>
    {
        const user = avatar(9, 10);
        const vehicle = car(0);
        const engine = fixture([ vehicle ], [ user ]);

        expect(engine.updateRoomObjectFloor(ROOM, vehicle.id, { x: 7, y: 9, z: 0 } as any, { x: 270, y: 0, z: 0 } as any, 0, null)).toBe(true);

        expect(vehicle.getDirection().x).toBe(0);
        expect(vehicle.model.getValue(RoomObjectVariable.FURNITURE_SEAT_DIRECTION)).toBe(270);
        expect(offsetOf(user)).toEqual({ x: 25, y: 0 });
    });

    it('a wired movement that turns the furni moves the sitters too', () =>
    {
        const user = avatar(9, 10);
        const vehicle = car(0);
        const engine = fixture([ vehicle ], [ user ]);

        engine.rollRoomObjectFloor(ROOM, vehicle.id, { x: 7, y: 9, z: 0 } as any, { x: 7, y: 9, z: 0 } as any, 500, { x: 270, y: 0, z: 0 } as any);

        expect(vehicle.model.getValue(RoomObjectVariable.FURNITURE_SEAT_DIRECTION)).toBe(270);
        expect(offsetOf(user)).toEqual({ x: 25, y: 0 });
    });

    it('a wired movement that keeps the direction, or gives none, syncs nothing', () =>
    {
        const vehicle = car(0, { [RoomObjectVariable.FURNITURE_SEAT_DIRECTION]: 270 });
        const engine = fixture([ vehicle ], []);
        const sync = vi.spyOn(engine as any, 'syncSeatOffsets');

        engine.rollRoomObjectFloor(ROOM, vehicle.id, { x: 7, y: 9, z: 0 } as any, { x: 8, y: 9, z: 0 } as any);
        engine.rollRoomObjectFloor(ROOM, vehicle.id, { x: 8, y: 9, z: 0 } as any, { x: 9, y: 9, z: 0 } as any, 500, { x: 270, y: 0, z: 0 } as any);

        expect(sync).not.toHaveBeenCalled();
        expect(vehicle.model.getValue(RoomObjectVariable.FURNITURE_SEAT_DIRECTION)).toBe(270);
    });

    it('an avatar that enters the room already on a seat takes the offset when it is created', () =>
    {
        const user = avatar(8, 11);
        const engine = fixture([ car(0) ], []);

        Object.assign(engine, { getRoomObjectUser: (): null => null, createRoomObjectUser: () => user, fixedUserLocation: (roomId: number, location: unknown) => location });

        expect(engine.addRoomObjectUser(ROOM, user.id, user.location as any, user.direction as any, 0, 1, null)).toBe(true);
        expect(offsetOf(user)).toEqual({ x: 0, y: 25 });
    });

    it('a state change alone leaves direction and offsets as they were', () =>
    {
        const user = avatar(8, 11);
        const vehicle = car(0);
        const engine = fixture([ vehicle ], [ user ]);
        const sync = vi.spyOn(engine as any, 'syncSeatOffsets');

        expect(engine.updateRoomObjectFloor(ROOM, vehicle.id, null, null, 8, null)).toBe(true);

        expect(sync).not.toHaveBeenCalled();
        expect(vehicle.model.getValue(RoomObjectVariable.FURNITURE_SEAT_DIRECTION)).toBeUndefined();
    });

    it('taking the furni away puts whoever stood on it back on the centre of the tile at once', () =>
    {
        const user = avatar(8, 11);
        const floor = [ car(0) ];
        const engine = fixture(floor, [ user ]);

        Object.assign(engine, {
            _sessionDataManager: { ...(engine as any)._sessionDataManager, userId: 99 },
            getRoomInstanceData: (): null => null,
            getRoomObject: (roomId: number, id: number) => (floor.find(object => (object.id === id)) || null),
            removeRoomObject: (roomId: number, id: number) => floor.splice(floor.findIndex(object => (object.id === id)), 1),
            setMouseDefault: vi.fn()
        });

        (engine as any).syncSeatOffsets(ROOM);
        expect(offsetOf(user)).toEqual({ x: 0, y: 25 });

        engine.removeRoomObjectFloor(ROOM, 1030, 0);

        expect(floor).toHaveLength(0);
        expect(offsetOf(user)).toEqual({ x: 0, y: 0 });
    });

    it('a furni that declares offsets but is not a seat moves nobody', () =>
    {
        const user = avatar(8, 11);
        const engine = fixture([ car(0) ], [ user ], []);

        (engine as any).syncSeatOffsets(ROOM);

        expect(offsetOf(user)).toEqual({ x: 0, y: 0 });
    });

    it('adds to the Builders Tool offset of the same furni', () =>
    {
        const user = avatar(8, 11);
        const engine = fixture([ car(0, { [RoomObjectVariable.FURNITURE_CUSTOM_OFFSET_X]: 10, [RoomObjectVariable.FURNITURE_CUSTOM_OFFSET_Y]: -5 }) ], [ user ]);

        (engine as any).syncSeatOffsets(ROOM);

        expect(offsetOf(user)).toEqual({ x: 10, y: 20 });
    });
});

describe('RoomEngine seat offsets of a unit carried by a furni', () =>
{
    const carried = (x: number, y: number) =>
    {
        const user = avatar(x, y);

        user.model.setValue(RoomObjectVariable.FIGURE_ATTACHED_FURNI, 1030);

        return user;
    };

    it('the furni between two tiles, mid-slide: the unit keeps the offset the furni declares', () =>
    {
        const rider = carried(7, 10);
        const sitter = avatar(7, 10);
        const vehicle = car(0);

        vehicle.location = { x: 7.4, y: 9.6, z: 0 };

        const engine = fixture([ vehicle ], [ rider, sitter ]);

        (engine as any).syncSeatOffsets(ROOM);

        expect(offsetOf(rider)).toEqual({ x: 0, y: 25 });
        // the footprint alone loses it: the tile is not inside one that starts at 7.4
        expect(offsetOf(sitter)).toEqual({ x: 0, y: 0 });
    });

    it('the offset is the one of the way the furni faces, and none on a diagonal', () =>
    {
        for(const [ degrees, offset ] of [ [ 270, { x: 25, y: 0 } ], [ 180, { x: 0, y: 0 } ], [ 225, { x: 0, y: 0 } ] ] as [ number, { x: number, y: number } ][])
        {
            const rider = carried(20, 20);
            const engine = fixture([ car(degrees) ], [ rider ]);

            (engine as any).syncSeatOffsets(ROOM);

            expect(offsetOf(rider)).toEqual(offset);
        }
    });

    it('a slide that turns the furni moves its riders to the new offset', () =>
    {
        const rider = carried(7, 10);
        const vehicle = car(0);
        const engine = fixture([ vehicle ], [ rider ]);

        engine.rollRoomObjectFloor(ROOM, vehicle.id, { x: 7, y: 9, z: 0 } as any, { x: 8, y: 9, z: 0 } as any, 250, { x: 270, y: 0, z: 0 } as any, 1);

        expect(offsetOf(rider)).toEqual({ x: 25, y: 0 });
    });

    it('a carrier that is no longer in the room: the tile under the unit decides again', () =>
    {
        const rider = carried(8, 11);
        const engine = fixture([], [ rider ]);

        (engine as any).syncSeatOffsets(ROOM);

        expect(offsetOf(rider)).toEqual({ x: 0, y: 0 });
    });

    it('att: the unit is handed to the furni with its place on it, and takes the furni\'s offset', () =>
    {
        const rider = avatar(20, 20);
        const vehicle = car(0);
        const engine = fixture([ vehicle ], [ rider ]);

        // what the unit's logic does with the message
        rider.processUpdateMessage.mockImplementation((message: ObjectAvatarAttachUpdateMessage) => rider.model.setValue(RoomObjectVariable.FIGURE_ATTACHED_FURNI, (message.carrier ? message.carrier.id : 0)));
        Object.assign(engine, { getRoomObjectUser: () => rider });

        expect(engine.updateRoomObjectUserAttachment(ROOM, rider.id, 1030, 1, 2, 1.15)).toBe(true);

        const message = rider.processUpdateMessage.mock.calls[0][0] as ObjectAvatarAttachUpdateMessage;

        expect(message).toBeInstanceOf(ObjectAvatarAttachUpdateMessage);
        expect(message.carrier).toBe(vehicle);
        expect({ x: message.offset.x, y: message.offset.y, z: message.offset.z }).toEqual({ x: 1, y: 2, z: 1.15 });
        expect(offsetOf(rider)).toEqual({ x: 0, y: 25 });
    });

    it('no att: a carried unit is let go and its tile decides, a unit nobody carries is told nothing', () =>
    {
        const rider = carried(20, 20);
        const walker = avatar(3, 3);
        const engine = fixture([ car(0) ], [ rider, walker ]);

        rider.processUpdateMessage.mockImplementation((message: ObjectAvatarAttachUpdateMessage) => rider.model.setValue(RoomObjectVariable.FIGURE_ATTACHED_FURNI, (message.carrier ? message.carrier.id : 0)));
        Object.assign(engine, { getRoomObjectUser: (roomId: number, id: number) => ((id === 1) ? rider : walker) });
        (engine as any).syncSeatOffsets(ROOM);

        expect(offsetOf(rider)).toEqual({ x: 0, y: 25 });

        expect(engine.updateRoomObjectUserAttachment(ROOM, 1, 0)).toBe(false);
        expect((rider.processUpdateMessage.mock.calls[0][0] as ObjectAvatarAttachUpdateMessage).carrier).toBeNull();
        expect(offsetOf(rider)).toEqual({ x: 0, y: 0 });

        expect(engine.updateRoomObjectUserAttachment(ROOM, 2, 0)).toBe(false);
        expect(walker.processUpdateMessage).not.toHaveBeenCalled();
    });

    it('att for a furni that is not in the room: the unit is not carried', () =>
    {
        const walker = avatar(3, 3);
        const engine = fixture([], [ walker ]);

        Object.assign(engine, { getRoomObjectUser: () => walker });

        expect(engine.updateRoomObjectUserAttachment(ROOM, 1, 1030, 1, 2, 1.15)).toBe(false);
        expect(walker.processUpdateMessage).not.toHaveBeenCalled();
    });
});

describe('RoomEngine seat offsets from the Builders Tool', () =>
{
    const sofa = (degrees: number, type: string) => thing(5, type, 3, 3, degrees, {
        [RoomObjectVariable.FURNITURE_SIZE_X]: 2,
        [RoomObjectVariable.FURNITURE_SIZE_Y]: 1,
        [RoomObjectVariable.FURNITURE_CUSTOM_OFFSET_X]: 30,
        [RoomObjectVariable.FURNITURE_CUSTOM_OFFSET_Y]: 0
    });

    it('a seat takes its sitter along, a furni that is not a seat does not', () =>
    {
        const onSofa = avatar(4, 3);
        const onTable = avatar(4, 3);

        (fixture([ sofa(0, 'sofa') ], [ onSofa ], [ 'sofa' ]) as any).syncSeatOffsets(ROOM);
        (fixture([ sofa(0, 'table') ], [ onTable ], [ 'sofa' ]) as any).syncSeatOffsets(ROOM);

        expect(offsetOf(onSofa)).toEqual({ x: 30, y: 0 });
        expect(offsetOf(onTable)).toEqual({ x: 0, y: 0 });
    });

    it('a 2 x 1 seat turned 90 degrees covers 1 x 2 tiles', () =>
    {
        const second = avatar(3, 4);
        const beside = avatar(4, 3);

        (fixture([ sofa(90, 'sofa') ], [ second, beside ], [ 'sofa' ]) as any).syncSeatOffsets(ROOM);

        expect(offsetOf(second)).toEqual({ x: 30, y: 0 });
        expect(offsetOf(beside)).toEqual({ x: 0, y: 0 });
    });
});
