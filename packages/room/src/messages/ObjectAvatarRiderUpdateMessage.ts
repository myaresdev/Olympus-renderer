import { ObjectStateUpdateMessage } from './ObjectStateUpdateMessage';

/* Where the avatar of a unit is drawn inside what its effect draws, in percent of a tile (see utils/RiderOffset). */
export class ObjectAvatarRiderUpdateMessage extends ObjectStateUpdateMessage
{
    private _ahead: number;
    private _right: number;
    private _up: number;

    constructor(ahead: number = 0, right: number = 0, up: number = 0)
    {
        super();

        this._ahead = ahead;
        this._right = right;
        this._up = up;
    }

    public get ahead(): number
    {
        return this._ahead;
    }

    public get right(): number
    {
        return this._right;
    }

    public get up(): number
    {
        return this._up;
    }
}
