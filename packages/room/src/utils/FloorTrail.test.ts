import { describe, expect, it } from 'vitest';
import { FLOOR_MARK_ALPHA, FLOOR_MARK_FADE, FLOOR_MARK_LIFETIME, FLOOR_MARK_MAX_GAP, FLOOR_MARK_SPACING, FLOOR_TRAIL_LIMIT, FLOOR_TRAIL_MAX_POINTS, floorMarkAlpha, FloorTrailPath, floorTrailPlace, parseFloorTrail } from './FloorTrail';

describe('parseFloorTrail', () =>
{
    it('reads pairs ahead, right', () =>
    {
        expect(parseFloorTrail('-72,-53,-72,53')).toEqual([ { ahead: -72, right: -53 }, { ahead: -72, right: 53 } ]);
        expect(parseFloorTrail('78.5,0')).toEqual([ { ahead: 78.5, right: 0 } ]);
    });

    it('refuses what is not a list of pairs', () =>
    {
        expect(parseFloorTrail('')).toBeNull();
        expect(parseFloorTrail(null)).toBeNull();
        expect(parseFloorTrail('10')).toBeNull();
        expect(parseFloorTrail('10,20,30')).toBeNull();
        expect(parseFloorTrail('10,')).toBeNull();
        expect(parseFloorTrail('a,b')).toBeNull();
        expect(parseFloorTrail('10,20,x,40')).toBeNull();
    });

    it('keeps a point within the limit', () =>
    {
        expect(parseFloorTrail('9999,-9999')).toEqual([ { ahead: FLOOR_TRAIL_LIMIT, right: -FLOOR_TRAIL_LIMIT } ]);
    });

    it('leaves out the points past the maximum', () =>
    {
        const many = Array.from({ length: (FLOOR_TRAIL_MAX_POINTS + 3) }, (_, index) => `${ index },0`).join(',');
        const points = parseFloorTrail(many);

        expect(points).toHaveLength(FLOOR_TRAIL_MAX_POINTS);
        expect(points[FLOOR_TRAIL_MAX_POINTS - 1]).toEqual({ ahead: (FLOOR_TRAIL_MAX_POINTS - 1), right: 0 });
    });

    it('refuses a bad number past the maximum too', () =>
    {
        const many = Array.from({ length: FLOOR_TRAIL_MAX_POINTS }, () => '1,0').join(',');

        expect(parseFloorTrail(many + ',x,0')).toBeNull();
    });
});

describe('floorTrailPlace', () =>
{
    const place = (degrees: number, ahead: number, right: number) =>
    {
        const result = floorTrailPlace(7, 9, degrees, { ahead, right });

        return [ Number(result.x.toFixed(4)), Number(result.y.toFixed(4)) ];
    };

    it('ahead of a unit that faces north is y - 1, its right is x + 1', () =>
    {
        expect(place(0, 100, 0)).toEqual([ 7, 8 ]);
        expect(place(0, 0, 100)).toEqual([ 8, 9 ]);
    });

    it('ahead of a unit that faces east is x + 1, its right is y + 1', () =>
    {
        expect(place(90, 100, 0)).toEqual([ 8, 9 ]);
        expect(place(90, 0, 100)).toEqual([ 7, 10 ]);
    });

    it('ahead of a unit that faces south is y + 1, its right is x - 1', () =>
    {
        expect(place(180, 100, 0)).toEqual([ 7, 10 ]);
        expect(place(180, 0, 100)).toEqual([ 6, 9 ]);
    });

    it('ahead of a unit that faces west is x - 1, its right is y - 1', () =>
    {
        expect(place(270, 100, 0)).toEqual([ 6, 9 ]);
        expect(place(270, 0, 100)).toEqual([ 7, 8 ]);
    });

    it('a diagonal keeps the distance', () =>
    {
        // south east: ahead is x + 1, y + 1
        expect(place(135, 100, 0)).toEqual([ 7.7071, 9.7071 ]);
        expect(place(135, 0, 100)).toEqual([ 6.2929, 9.7071 ]);
    });

    it('the rear wheels of a car are behind it, one each side', () =>
    {
        const left = floorTrailPlace(0, 0, 90, { ahead: -72, right: -53 });
        const right = floorTrailPlace(0, 0, 90, { ahead: -72, right: 53 });

        expect(left.x).toBeCloseTo(-0.72);
        expect(left.y).toBeCloseTo(-0.53);
        expect(right.x).toBeCloseTo(-0.72);
        expect(right.y).toBeCloseTo(0.53);
    });
});

describe('floorMarkAlpha', () =>
{
    it('is full until the fade begins', () =>
    {
        expect(floorMarkAlpha(0)).toBe(FLOOR_MARK_ALPHA);
        expect(floorMarkAlpha(-50)).toBe(FLOOR_MARK_ALPHA);
        expect(floorMarkAlpha(FLOOR_MARK_LIFETIME - FLOOR_MARK_FADE)).toBe(FLOOR_MARK_ALPHA);
    });

    it('fades to nothing at the end of its life', () =>
    {
        expect(floorMarkAlpha(FLOOR_MARK_LIFETIME - (FLOOR_MARK_FADE / 2))).toBe(Math.round(FLOOR_MARK_ALPHA / 2));
        expect(floorMarkAlpha(FLOOR_MARK_LIFETIME)).toBe(0);
        expect(floorMarkAlpha(FLOOR_MARK_LIFETIME + 1000)).toBe(0);
        expect(floorMarkAlpha(NaN)).toBe(0);
    });
});

describe('FloorTrailPath', () =>
{
    it('starts with a mark where the unit is', () =>
    {
        const path = new FloorTrailPath();

        expect(path.advance(3, 4)).toEqual([ { x: 3, y: 4 } ]);
    });

    it('leaves nothing until the unit has gone the spacing', () =>
    {
        const path = new FloorTrailPath();

        path.advance(3, 4);

        expect(path.advance(3 + (FLOOR_MARK_SPACING / 2), 4)).toEqual([]);
        expect(path.advance(3, 4)).toEqual([]);
    });

    it('leaves one mark per spacing along the way, and goes on from the last', () =>
    {
        const path = new FloorTrailPath();

        path.advance(0, 0);

        const places = path.advance((FLOOR_MARK_SPACING * 3.5), 0);

        expect(places).toHaveLength(3);
        expect(places[0].x).toBeCloseTo(FLOOR_MARK_SPACING);
        expect(places[2].x).toBeCloseTo(FLOOR_MARK_SPACING * 3);
        expect(places.every(place => (place.y === 0))).toBe(true);

        // half a spacing was left over: another half reaches the next mark
        const next = path.advance((FLOOR_MARK_SPACING * 4.01), 0);

        expect(next).toHaveLength(1);
        expect(next[0].x).toBeCloseTo(FLOOR_MARK_SPACING * 4);
    });

    it('follows a diagonal', () =>
    {
        const path = new FloorTrailPath();

        path.advance(0, 0);

        const places = path.advance(1, 1);

        expect(places).toHaveLength(Math.floor(Math.SQRT2 / FLOOR_MARK_SPACING));
        expect(places[0].x).toBeCloseTo(places[0].y);
        expect(Math.hypot(places[0].x, places[0].y)).toBeCloseTo(FLOOR_MARK_SPACING);
    });

    it('draws nothing across a jump, and goes on from where the unit landed', () =>
    {
        const path = new FloorTrailPath();

        path.advance(0, 0);

        expect(path.advance((FLOOR_MARK_MAX_GAP + 1), 0)).toEqual([]);
        expect(path.advance((FLOOR_MARK_MAX_GAP + 1 + FLOOR_MARK_SPACING), 0)).toHaveLength(1);
    });

    it('ignores a place that is not a number', () =>
    {
        const path = new FloorTrailPath();

        expect(path.advance(NaN, 0)).toEqual([]);
        expect(path.advance(2, 2)).toEqual([ { x: 2, y: 2 } ]);
    });
});
