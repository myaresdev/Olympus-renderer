import { ObjectStateUpdateMessage } from './ObjectStateUpdateMessage';

/* Where a unit is drawn, in percent of a tile from its tile, reached in duration ms (see utils/UnitOffset). */
export class ObjectAvatarOffsetUpdateMessage extends ObjectStateUpdateMessage
{
    private _x: number;
    private _y: number;
    private _duration: number;

    constructor(x: number = 0, y: number = 0, duration: number = 0)
    {
        super();

        this._x = x;
        this._y = y;
        this._duration = duration;
    }

    public get x(): number
    {
        return this._x;
    }

    public get y(): number
    {
        return this._y;
    }

    public get duration(): number
    {
        return this._duration;
    }
}
