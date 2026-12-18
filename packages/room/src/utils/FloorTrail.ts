/*
 * Marks left on the floor by points that move with a unit: the tyres of a car that skids. The server
 * asks for them with the status action "trl a,r[,a,r...]": each pair is a point, in percent of a tile,
 * a ahead of the unit and r to its right, the way the unit faces. The points are taken from the unit's
 * place in the room (its tile, or the point between two tiles while it moves); an "ofs" does not move
 * them. They leave marks while the unit moves, until its next status: a status without "trl" stops
 * them. A mark fades and goes on its own.
 */

export interface IFloorTrailPoint
{
    ahead: number;
    right: number;
}

export interface IFloorPlace
{
    x: number;
    y: number;
}

export const FLOOR_TRAIL_LIMIT = 300;
export const FLOOR_TRAIL_MAX_POINTS = 8;

/* Tiles a point travels between two of its marks. */
export const FLOOR_MARK_SPACING = 0.125;

/* A unit found further than this from its last mark was put there, it did not go there: nothing in between. */
export const FLOOR_MARK_MAX_GAP = 1.5;

/* Milliseconds a mark lasts, the last FLOOR_MARK_FADE of them fading. */
export const FLOOR_MARK_LIFETIME = 6000;
export const FLOOR_MARK_FADE = 2500;

/* Of 255. Marks overlap along a trail, which darkens it. */
export const FLOOR_MARK_ALPHA = 80;

/* The oldest marks of a room go when it has more than these. */
export const FLOOR_MARKS_PER_ROOM = 320;

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

const readNumber = (text: string): number =>
{
    if((text === undefined) || (text === null) || (text.trim() === '')) return NaN;

    return Number(text);
};

/* "a,r" or more pairs; null for anything else. Points past FLOOR_TRAIL_MAX_POINTS are left out. */
export const parseFloorTrail = (value: string): IFloorTrailPoint[] =>
{
    if(!value) return null;

    const parts = value.split(',');

    if((parts.length < 2) || ((parts.length % 2) !== 0)) return null;

    const points: IFloorTrailPoint[] = [];

    for(let index = 0; index < parts.length; index += 2)
    {
        const ahead = readNumber(parts[index]);
        const right = readNumber(parts[index + 1]);

        if(!Number.isFinite(ahead) || !Number.isFinite(right)) return null;

        if(points.length < FLOOR_TRAIL_MAX_POINTS)
        {
            points.push({
                ahead: clamp(ahead, -FLOOR_TRAIL_LIMIT, FLOOR_TRAIL_LIMIT),
                right: clamp(right, -FLOOR_TRAIL_LIMIT, FLOOR_TRAIL_LIMIT)
            });
        }
    }

    return points;
};

/* Where a point is in the room, for a unit at (x, y) facing degrees (0 is north, y - 1; 90 is east, x + 1). */
export const floorTrailPlace = (x: number, y: number, degrees: number, point: IFloorTrailPoint): IFloorPlace =>
{
    const angle = ((degrees * Math.PI) / 180);
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);

    return {
        x: (x + (((point.ahead * sin) + (point.right * cos)) / 100)),
        y: (y + (((point.right * sin) - (point.ahead * cos)) / 100))
    };
};

/* How visible a mark is, of 255, age milliseconds after it was left. */
export const floorMarkAlpha = (age: number): number =>
{
    if(!(age < FLOOR_MARK_LIFETIME)) return 0;

    const left = (FLOOR_MARK_LIFETIME - Math.max(0, age));

    if(left >= FLOOR_MARK_FADE) return FLOOR_MARK_ALPHA;

    return Math.round((FLOOR_MARK_ALPHA * left) / FLOOR_MARK_FADE);
};

/* The way of one unit while it leaves marks: where it has to leave the next ones. */
export class FloorTrailPath
{
    private _started: boolean = false;
    private _x: number = 0;
    private _y: number = 0;

    /*
     * The unit is at (x, y) now: the places where it leaves marks, in the order it went through them.
     * The first is where the trail starts, then one every FLOOR_MARK_SPACING along the way.
     */
    public advance(x: number, y: number): IFloorPlace[]
    {
        if(!Number.isFinite(x) || !Number.isFinite(y)) return [];

        if(!this._started)
        {
            this._started = true;
            this._x = x;
            this._y = y;

            return [ { x, y } ];
        }

        const distance = Math.hypot((x - this._x), (y - this._y));

        if(distance < FLOOR_MARK_SPACING) return [];

        if(distance > FLOOR_MARK_MAX_GAP)
        {
            this._x = x;
            this._y = y;

            return [];
        }

        const fromX = this._x;
        const fromY = this._y;
        const count = Math.floor(distance / FLOOR_MARK_SPACING);
        const places: IFloorPlace[] = [];

        for(let step = 1; step <= count; step++)
        {
            const progress = ((step * FLOOR_MARK_SPACING) / distance);

            places.push({
                x: (fromX + ((x - fromX) * progress)),
                y: (fromY + ((y - fromY) * progress))
            });
        }

        const last = places[places.length - 1];

        this._x = last.x;
        this._y = last.y;

        return places;
    }
}
