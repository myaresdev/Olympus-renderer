/*
 * A unit drawn away from its tile, in percent of a tile on the room axes (the unit of the seat
 * offsets). The server asks for it with the status action "ofs x,y[,ms]": the drawing goes there in
 * ms milliseconds at constant speed, from where it is drawn at that moment. The offset stays until the
 * next "ofs", a status without one keeps it. "dur ms" is how long the unit takes to reach the tile of
 * its "mv" (the classic 500 when it is absent).
 */

export interface IUnitOffset
{
    x: number;
    y: number;
    duration: number;
}

export const UNIT_OFFSET_LIMIT = 99;
export const UNIT_OFFSET_MAX_DURATION = 10000;
export const MOVE_DURATION_MIN = 50;
export const MOVE_DURATION_MAX = 10000;

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

const readNumber = (text: string): number =>
{
    if((text === undefined) || (text === null) || (text.trim() === '')) return NaN;

    return Number(text);
};

/* "x,y" or "x,y,ms"; null for anything else. */
export const parseUnitOffset = (value: string): IUnitOffset =>
{
    if(!value) return null;

    const parts = value.split(',');

    if((parts.length < 2) || (parts.length > 3)) return null;

    const x = readNumber(parts[0]);
    const y = readNumber(parts[1]);
    const duration = (parts.length === 3) ? readNumber(parts[2]) : 0;

    if(!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(duration)) return null;

    return {
        x: clamp(x, -UNIT_OFFSET_LIMIT, UNIT_OFFSET_LIMIT),
        y: clamp(y, -UNIT_OFFSET_LIMIT, UNIT_OFFSET_LIMIT),
        duration: Math.round(clamp(duration, 0, UNIT_OFFSET_MAX_DURATION))
    };
};

/* Milliseconds of a "dur" action; null when it is not a number. */
export const parseMoveDuration = (value: string): number =>
{
    const duration = readNumber(value);

    if(!Number.isFinite(duration)) return null;

    return Math.round(clamp(duration, MOVE_DURATION_MIN, MOVE_DURATION_MAX));
};

/* The offset of one unit over time: where it is drawn at a given moment. */
export class UnitOffsetBlend
{
    private _fromX: number = 0;
    private _fromY: number = 0;
    private _toX: number = 0;
    private _toY: number = 0;
    private _start: number = 0;
    private _duration: number = 0;

    /* Towards (x, y), starting from where the unit is drawn at this time. */
    public set(x: number, y: number, duration: number, time: number): void
    {
        const from = this.at(time);

        this._fromX = from.x;
        this._fromY = from.y;
        this._toX = x;
        this._toY = y;
        this._start = time;
        this._duration = Math.max(0, duration);
    }

    public at(time: number): { x: number, y: number }
    {
        if((this._duration <= 0) || (time >= (this._start + this._duration))) return { x: this._toX, y: this._toY };

        if(time <= this._start) return { x: this._fromX, y: this._fromY };

        const progress = ((time - this._start) / this._duration);

        return {
            x: (this._fromX + ((this._toX - this._fromX) * progress)),
            y: (this._fromY + ((this._toY - this._fromY) * progress))
        };
    }
}
