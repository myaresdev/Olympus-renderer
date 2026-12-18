import { RoomObjectCategory } from '@olympus/api';
import { describe, expect, it } from 'vitest';
import { FloorMarkVisualization } from './object/visualization/FloorMarkVisualization';
import { RoomFloorTrails } from './RoomFloorTrails';
import { FLOOR_MARK_LIFETIME, FLOOR_MARK_SPACING, FLOOR_MARKS_PER_ROOM } from './utils/FloorTrail';

const ROOM = 59;
const UNIT = 3;
const REAR_WHEELS = [ { ahead: -72, right: -53 }, { ahead: -72, right: 53 } ];

const world = () =>
{
    const marks = new Map<number, any>();
    const removed: number[] = [];
    const unit = {
        location: { x: 5, y: 5, z: 0.5 },
        direction: { x: 90, y: 0, z: 0 },
        getLocation() { return this.location; },
        getDirection() { return this.direction; }
    };
    const units = new Map<number, any>([ [ UNIT, unit ] ]);
    const instance = {
        createRoomObject(id: number, stateCount: number, type: string, category: number)
        {
            const object = {
                id, type, category,
                location: null as any,
                visualization: null as any,
                isReady: false,
                setLocation(location: any) { this.location = { x: location.x, y: location.y, z: location.z }; },
                setVisualization(visualization: any) { this.visualization = visualization; }
            };

            marks.set(id, object);

            return object;
        },
        removeRoomObject(id: number, category: number)
        {
            expect(category).toBe(RoomObjectCategory.FLOOR_MARK);

            marks.delete(id);
            removed.push(id);
        }
    };
    const rooms = new Map<number, any>([ [ ROOM, instance ] ]);
    const trails = new RoomFloorTrails({
        getRoomInstance: (roomId: number) => (rooms.get(roomId) || null),
        getRoomObjectUser: (roomId: number, objectId: number) => ((roomId === ROOM) ? (units.get(objectId) || null) : null)
    });

    return { marks, removed, unit, units, rooms, trails };
};

describe('RoomFloorTrails', () =>
{
    it('a unit with a trail leaves a mark per point where it is, ready and of the mark category', () =>
    {
        const { marks, trails } = world();

        trails.setTrail(ROOM, UNIT, REAR_WHEELS);
        trails.update(1000);

        expect(marks.size).toBe(2);
        expect(trails.markCount(ROOM)).toBe(2);

        const [ left, right ] = Array.from(marks.values());

        // the unit faces east: behind it is x - 0.72, its left is y - 0.53
        expect(left.location.x).toBeCloseTo(4.28);
        expect(left.location.y).toBeCloseTo(4.47);
        expect(right.location.x).toBeCloseTo(4.28);
        expect(right.location.y).toBeCloseTo(5.53);
        expect(left.location.z).toBe(0.5);
        expect(left.category).toBe(RoomObjectCategory.FLOOR_MARK);
        expect(left.type).toBe(RoomFloorTrails.MARK_TYPE);
        expect(left.isReady).toBe(true);
        expect(left.visualization).toBeInstanceOf(FloorMarkVisualization);
    });

    it('leaves more as the unit moves, none while it stands', () =>
    {
        const { marks, unit, trails } = world();

        trails.setTrail(ROOM, UNIT, REAR_WHEELS);
        trails.update(1000);
        trails.update(1016);

        expect(marks.size).toBe(2);

        unit.location = { x: (5 + (FLOOR_MARK_SPACING * 3)), y: 5, z: 0.5 };
        trails.update(1032);

        expect(marks.size).toBe(8);
    });

    it('a new packet with the same trail goes on from the last mark', () =>
    {
        const { marks, unit, trails } = world();

        trails.setTrail(ROOM, UNIT, REAR_WHEELS);
        trails.update(1000);
        trails.setTrail(ROOM, UNIT, REAR_WHEELS);
        trails.update(1016);

        expect(marks.size).toBe(2);

        unit.location = { x: (5 + FLOOR_MARK_SPACING), y: 5, z: 0.5 };
        trails.update(1032);

        expect(marks.size).toBe(4);
    });

    it('a status without a trail ends it, the marks stay', () =>
    {
        const { marks, unit, trails } = world();

        trails.setTrail(ROOM, UNIT, REAR_WHEELS);
        trails.update(1000);
        trails.setTrail(ROOM, UNIT, null);

        expect(trails.trailCount).toBe(0);

        unit.location = { x: 6, y: 5, z: 0.5 };
        trails.update(1016);

        expect(marks.size).toBe(2);
    });

    it('a mark goes when its life is over', () =>
    {
        const { marks, removed, trails } = world();

        trails.setTrail(ROOM, UNIT, REAR_WHEELS);
        trails.update(1000);
        trails.update(1000 + FLOOR_MARK_LIFETIME - 1);

        expect(marks.size).toBe(2);

        trails.update(1000 + FLOOR_MARK_LIFETIME);

        expect(marks.size).toBe(0);
        expect(removed).toHaveLength(2);
        expect(trails.markCount(ROOM)).toBe(0);
    });

    it('the oldest marks go when the room has too many', () =>
    {
        const { marks, unit, trails } = world();

        trails.setTrail(ROOM, UNIT, REAR_WHEELS);

        let time = 1000;

        for(let step = 0; step < FLOOR_MARKS_PER_ROOM; step++)
        {
            unit.location = { x: (5 + (step * FLOOR_MARK_SPACING)), y: 5, z: 0.5 };
            trails.update(time);

            time += 1;
        }

        expect(marks.size).toBe(FLOOR_MARKS_PER_ROOM);
        expect(marks.has(1)).toBe(false);
    });

    it('forgets a unit that left and a room that was removed', () =>
    {
        const { marks, units, unit, trails } = world();

        trails.setTrail(ROOM, UNIT, REAR_WHEELS);
        trails.update(1000);

        units.delete(UNIT);
        trails.update(1016);

        expect(trails.trailCount).toBe(0);
        expect(marks.size).toBe(2);

        units.set(UNIT, unit);
        trails.setTrail(ROOM, UNIT, REAR_WHEELS);
        trails.removeUnit(ROOM, UNIT);

        expect(trails.trailCount).toBe(0);

        trails.setTrail(ROOM, UNIT, REAR_WHEELS);
        trails.removeRoom(ROOM);

        expect(trails.trailCount).toBe(0);
        expect(trails.markCount(ROOM)).toBe(0);
    });

    it('does nothing for a room that is not there', () =>
    {
        const { marks, rooms, trails } = world();

        trails.setTrail(ROOM, UNIT, REAR_WHEELS);
        rooms.delete(ROOM);
        trails.update(1000);

        expect(marks.size).toBe(0);
        expect(trails.markCount(ROOM)).toBe(0);
    });
});
