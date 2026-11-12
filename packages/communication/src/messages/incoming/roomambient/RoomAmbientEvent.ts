import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { RoomAmbientParser } from '../../parser';

export class RoomAmbientEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, RoomAmbientParser);
    }

    public getParser(): RoomAmbientParser
    {
        return this.parser as RoomAmbientParser;
    }
}
