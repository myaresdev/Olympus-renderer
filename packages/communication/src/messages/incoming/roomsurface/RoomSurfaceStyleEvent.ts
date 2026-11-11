import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { RoomSurfaceStyleParser } from '../../parser';

export class RoomSurfaceStyleEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, RoomSurfaceStyleParser);
    }

    public getParser(): RoomSurfaceStyleParser
    {
        return this.parser as RoomSurfaceStyleParser;
    }
}
