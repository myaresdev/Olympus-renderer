import { IRoomObjectController, IVector3D } from '@olympus/api';
import { ObjectStateUpdateMessage } from './ObjectStateUpdateMessage';

/* The floor object that carries a unit and where the unit is from it, in tiles (see utils/UnitAttachment); no object lets go of the unit. */
export class ObjectAvatarAttachUpdateMessage extends ObjectStateUpdateMessage
{
    private _carrier: IRoomObjectController;
    private _offset: IVector3D;

    constructor(carrier: IRoomObjectController = null, offset: IVector3D = null)
    {
        super();

        this._carrier = carrier;
        this._offset = offset;
    }

    public get carrier(): IRoomObjectController
    {
        return this._carrier;
    }

    public get offset(): IVector3D
    {
        return this._offset;
    }
}
