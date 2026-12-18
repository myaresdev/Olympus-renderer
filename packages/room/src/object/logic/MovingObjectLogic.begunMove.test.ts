import { IRoomObjectController, IVector3D } from '@olympus/api';
import { Vector3d } from '@olympus/utils';
import { describe, expect, it } from 'vitest';
import { ObjectMoveUpdateMessage } from '../../messages';
import { MovingObjectLogic } from './MovingObjectLogic';

const createObject = () => {
    const location = new Vector3d();
    const direction = new Vector3d();

    return {
        location,
        direction,
        getLocation: () => location,
        setLocation: (vector: IVector3D) => {
            location.assign(vector);
        },
        getDirection: () => direction,
        setDirection: (vector: IVector3D) => {
            if (vector) direction.assign(vector);
        },
        setLogic: () => null,
        model: null
    } as unknown as IRoomObjectController & { location: Vector3d, direction: Vector3d };
};

// A driven vehicle: the server starts a hop of one tile when the one before ends,
// says it began a millisecond ago and lets it last a little longer than its own
// cadence, so the next hop finds the vehicle still moving.
const CADENCE = 200;
const OVERLAP = 50;
const FRAME = 16;

const hop = (from: number[], to: number[], degrees: number, duration: number = CADENCE + OVERLAP) =>
    new ObjectMoveUpdateMessage(new Vector3d(from[0], from[1], 0), new Vector3d(to[0], to[1], 0), new Vector3d(degrees), true, duration, 1);

interface Sample { time: number, x: number, y: number, degrees: number }

// Drives the logic at ~60fps; each message is delivered right after the first
// tick at/past its arrival time. Samples are taken after every tick, and before
// each delivery (arrivals).
const simulate = (arrivals: { time: number, message: ObjectMoveUpdateMessage }[], totalTime: number) => {
    const object = createObject();
    const logic = new MovingObjectLogic();

    logic.setObject(object);

    const read = (time: number): Sample => ({ time, x: object.location.x, y: object.location.y, degrees: object.direction.x });
    const samples: Sample[] = [];
    const before: Sample[] = [];
    const pending = [...arrivals];

    for (let time = FRAME; time <= totalTime; time += FRAME) {
        logic.update(time);

        while (pending.length && (pending[0].time <= time)) {
            before.push(read(time));
            logic.processUpdateMessage(pending.shift().message);
        }

        samples.push(read(time));
    }

    return { samples, before };
};

const step = (a: Sample, b: Sample) => Math.hypot(b.x - a.x, b.y - a.y);

describe('MovingObjectLogic moves that have already begun', () => {
    it('starts where the message says when nothing is in progress', () => {
        const { samples } = simulate([{ time: 100, message: hop([5, 5], [6, 5], 90) }], 600);
        const first = samples.find(sample => sample.time >= 100);

        expect(first.x).toBeGreaterThanOrEqual(5);
        expect(first.x).toBeLessThan(5.01);
        expect(first.degrees).toBe(90);
        expect(samples[samples.length - 1].x).toBe(6);
    });

    it('goes on without a stop or a jump through hops that arrive early or late', () => {
        // the server's cadence with delivery jitter either way
        const jitter = [0, 12, -15, 20, -8, 5, -20, 16, 0, -11, 18, -4];
        const arrivals = jitter.map((late, index) => ({
            time: 100 + (index * CADENCE) + late,
            message: hop([5 + index, 5], [6 + index, 5], 90)
        }));
        const lastArrival = arrivals[arrivals.length - 1].time;
        const { samples, before } = simulate(arrivals, lastArrival + 600);
        const moving = samples.filter(sample => (sample.time > 100 + FRAME) && (sample.time <= lastArrival));
        const steady = FRAME / CADENCE;

        for (let index = 1; index < moving.length; index++) {
            const moved = moving[index].x - moving[index - 1].x;

            // never still, never back, never much faster than the server's speed
            expect(moved).toBeGreaterThan(steady * 0.6);
            expect(moved).toBeLessThan(steady * 1.4);
        }

        // never queued: each hop finds the vehicle less than half a tile short of the last one's end
        for (let index = 1; index < before.length; index++) {
            const end = 5 + index;

            expect(before[index].x).toBeLessThanOrEqual(end);
            expect(end - before[index].x).toBeLessThan(0.5);
        }

        expect(samples[samples.length - 1].x).toBe(5 + jitter.length);
    });

    it('keeps the point a vehicle turns about where it is when the turn moves its origin', () => {
        // where that point is from the origin, by direction: the origin moves when the vehicle turns
        const pivot: Record<number, number[]> = { 90: [3, 0], 135: [1, 2], 180: [0, 3] };
        const origin = (point: number[], degrees: number) => [point[0] - pivot[degrees][0], point[1] - pivot[degrees][1]];

        // east, then south-east about the point, then south: the server sends each
        // turn from the origin the new direction has with the point where it was
        const arrivals = [
            { time: 100, message: hop(origin([8, 5], 90), origin([9, 5], 90), 90) },
            { time: 292, message: hop(origin([9, 5], 90), origin([10, 5], 90), 90) },
            { time: 505, message: hop(origin([10, 5], 135), origin([11, 6], 135), 135) },
            { time: 698, message: hop(origin([11, 6], 135), origin([12, 7], 135), 135) },
            { time: 904, message: hop(origin([12, 7], 180), origin([12, 8], 180), 180) }
        ];
        const { samples } = simulate(arrivals, 1600);
        const point = (sample: Sample): Sample => ({ ...sample, x: sample.x + pivot[sample.degrees][0], y: sample.y + pivot[sample.degrees][1] });
        const moving = samples.filter(sample => sample.time > 100 + FRAME).map(point);

        // a diagonal tile is 1.41 long: nowhere near the tiles the origin moves by at a turn
        for (let index = 1; index < moving.length; index++) expect(step(moving[index - 1], moving[index])).toBeLessThan(0.2);

        // the picture turns with the packet, not when the hop before it ends
        expect(samples.find(sample => sample.time >= 505).degrees).toBe(135);
        expect(samples.find(sample => sample.time >= 904).degrees).toBe(180);

        const last = samples[samples.length - 1];

        expect([last.x, last.y]).toEqual(origin([12, 8], 180));
    });

    it('takes over from slides still waiting their turn', () => {
        const slide = (fromX: number, toX: number) => new ObjectMoveUpdateMessage(new Vector3d(fromX, 5, 0), new Vector3d(toX, 5, 0), null, true, 500);
        // the second slide waits for the first; too close to it to be read as a roller's cadence
        const { samples } = simulate([
            { time: 100, message: slide(5, 6) },
            { time: 180, message: slide(6, 7) },
            { time: 400, message: hop([7, 5], [8, 5], 90) }
        ], 1200);

        const moving = samples.filter(sample => sample.time > 100 + FRAME);

        for (let index = 1; index < moving.length; index++) expect(Math.abs(moving[index].x - moving[index - 1].x)).toBeLessThan(0.3);

        const arrival = samples.findIndex(sample => sample.time >= 400);

        // from where it is drawn towards the new end, over the new move's time alone
        expect(samples.find(sample => sample.time >= 400 + CADENCE + OVERLAP + FRAME).x).toBe(8);
        expect(samples[arrival].x).toBeLessThan(6);
    });
});
