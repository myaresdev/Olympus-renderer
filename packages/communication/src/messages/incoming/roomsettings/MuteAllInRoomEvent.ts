import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { MuteAllInRoomParser } from '../../parser';

export class MuteAllInRoomEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, MuteAllInRoomParser);
    }

    public getParser(): MuteAllInRoomParser
    {
        return this.parser as MuteAllInRoomParser;
    }
}
