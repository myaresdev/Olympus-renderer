import { IRoomObjectController, IVector3D, RoomObjectVariable } from '@olympus/api';
import { Vector3d } from '@olympus/utils';
import { describe, expect, it } from 'vitest';
import { ObjectAvatarAttachUpdateMessage, ObjectMoveUpdateMessage } from '../../messages';
import { RoomObjectModel } from '../RoomObjectModel';
import { MovingObjectLogic } from './MovingObjectLogic';

type Thing = IRoomObjectController & { location: Vector3d };

const createThing = (id: number, x: number, y: number, z: number = 0) =>
{
    const location = new Vector3d(x, y, z);
    const direction = new Vector3d();
    const logic = new MovingObjectLogic();

    const thing = {
        id,
        location,
        model: new RoomObjectModel(),
        logic,
        getLocation: () => location,
        setLocation: (vector: IVector3D) =>
        {
            if(vector) location.assign(vector);
        },
        getDirection: () => direction,
        setDirection: (vector: IVector3D) =>
        {
            if(vector) direction.assign(vector);
        },
        setLogic: (): void => null
    } as unknown as Thing;

    logic.setObject(thing);

    return thing;
};

const FRAME = 16;

// The room updates its floor objects before its units: the rider reads where the car is drawn this frame.
const frame = (time: number, car: Thing, rider: Thing) =>
{
    if(car.logic) (car.logic as MovingObjectLogic).update(time);

    (rider.logic as MovingObjectLogic).update(time);
};

const hop = (from: number[], to: number[], duration: number) =>
    new ObjectMoveUpdateMessage(new Vector3d(from[0], from[1], 0), new Vector3d(to[0], to[1], 0), new Vector3d(180), true, duration, 1);

const status = (x: number, y: number, z: number) => new ObjectMoveUpdateMessage(new Vector3d(x, y, z), null, new Vector3d(180));

const SEAT = new Vector3d(1, 2, 1.15);

const attached = (rider: Thing) => (rider.model.getValue<number>(RoomObjectVariable.FIGURE_ATTACHED_FURNI) || 0);

describe('MovingObjectLogic carried object', () =>
{
    it('is drawn at its offset from the carrier on every frame of the carrier\'s slides, and never anywhere else', () =>
    {
        const car = createThing(1030, 5, 5);
        const rider = createThing(1, 6, 7, 1.15);

        frame(FRAME, car, rider);

        let time = FRAME;
        let moved = 0;

        // three hops of one tile every 200 ms; with each, the rider's status says the seat tile the hop ends on
        for(let step = 0; step < 3; step++)
        {
            car.logic.processUpdateMessage(hop([ 5, 5 + step ], [ 5, 6 + step ], 250));
            rider.logic.processUpdateMessage(status(6, 8 + step, 1.15));
            rider.logic.processUpdateMessage(new ObjectAvatarAttachUpdateMessage(car, SEAT));

            // the status put it nowhere, not even before the next frame
            expect(rider.location.x).toBeCloseTo(car.location.x + 1, 9);
            expect(rider.location.y).toBeCloseTo(car.location.y + 2, 9);

            for(const end = (time + 200); time < end;)
            {
                const before = rider.location.y;

                time += FRAME;
                frame(time, car, rider);

                expect(rider.location.x).toBeCloseTo(car.location.x + 1, 9);
                expect(rider.location.y).toBeCloseTo(car.location.y + 2, 9);
                expect(rider.location.z).toBeCloseTo(car.location.z + 1.15, 9);
                expect(rider.location.y).toBeGreaterThanOrEqual(before);

                if(rider.location.y > before) moved++;
            }
        }

        expect(moved).toBeGreaterThan(30);
        expect(attached(rider)).toBe(1030);

        // the last hop ends: the rider is on the seat tile its last status said
        for(let i = 0; i < 10; i++) frame((time += FRAME), car, rider);

        expect(car.location.y).toBeCloseTo(8, 9);
        expect(rider.location.y).toBeCloseTo(10, 9);
    });

    it('a status with no carrier lets go: the object is where that status says', () =>
    {
        const car = createThing(1030, 5, 5);
        const rider = createThing(1, 6, 7, 1.15);

        frame(FRAME, car, rider);
        car.logic.processUpdateMessage(hop([ 5, 5 ], [ 5, 6 ], 250));
        rider.logic.processUpdateMessage(status(6, 8, 1.15));
        rider.logic.processUpdateMessage(new ObjectAvatarAttachUpdateMessage(car, SEAT));
        frame(FRAME * 5, car, rider);

        expect(rider.location.y).toBeLessThan(8);

        rider.logic.processUpdateMessage(status(6, 8, 1.15));
        rider.logic.processUpdateMessage(new ObjectAvatarAttachUpdateMessage());

        expect(rider.location.x).toBe(6);
        expect(rider.location.y).toBe(8);
        expect(rider.location.z).toBe(1.15);
        expect(attached(rider)).toBe(0);

        // and stays there while the car goes on
        frame(FRAME * 8, car, rider);

        expect(rider.location.y).toBe(8);
    });

    it('a carrier taken out of the room lets go on the next frame', () =>
    {
        const car = createThing(1030, 5, 5);
        const rider = createThing(1, 6, 7, 1.15);

        frame(FRAME, car, rider);
        car.logic.processUpdateMessage(hop([ 5, 5 ], [ 5, 6 ], 250));
        rider.logic.processUpdateMessage(status(6, 8, 1.15));
        rider.logic.processUpdateMessage(new ObjectAvatarAttachUpdateMessage(car, SEAT));
        frame(FRAME * 5, car, rider);

        // what RoomObject.dispose leaves behind
        (car as { logic: unknown }).logic = null;

        frame(FRAME * 6, car, rider);

        expect(rider.location.x).toBe(6);
        expect(rider.location.y).toBe(8);
        expect(attached(rider)).toBe(0);
    });

    it('an object nobody carries ignores a let go, and one told of a carrier that is gone is not carried', () =>
    {
        const car = createThing(1030, 5, 5);
        const rider = createThing(1, 6, 7, 1.15);

        rider.logic.processUpdateMessage(new ObjectAvatarAttachUpdateMessage());

        expect(rider.location.y).toBe(7);
        expect(rider.model.getValue(RoomObjectVariable.FIGURE_ATTACHED_FURNI)).toBeUndefined();

        (car as { logic: unknown }).logic = null;
        rider.logic.processUpdateMessage(new ObjectAvatarAttachUpdateMessage(car, SEAT));
        frame(FRAME, car, rider);

        expect(rider.location.y).toBe(7);
        expect(attached(rider)).toBe(0);
    });

    it('a walk that starts in the same status as the let go goes on from its own start', () =>
    {
        const car = createThing(1030, 5, 5);
        const rider = createThing(1, 6, 7, 1.15);

        frame(FRAME, car, rider);
        rider.logic.processUpdateMessage(new ObjectAvatarAttachUpdateMessage(car, SEAT));
        rider.logic.processUpdateMessage(new ObjectMoveUpdateMessage(new Vector3d(6, 7, 0), new Vector3d(7, 7, 0), new Vector3d(90)));
        rider.logic.processUpdateMessage(new ObjectAvatarAttachUpdateMessage());

        expect(rider.location.x).toBe(6);
        expect(rider.location.z).toBe(0);

        frame(FRAME + 200, car, rider);

        expect(rider.location.x).toBeCloseTo(6.4, 6);

        frame(FRAME + 600, car, rider);

        expect(rider.location.x).toBe(7);
    });
});
