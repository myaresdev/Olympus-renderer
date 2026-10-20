import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { SnowWarInitArenaParser } from '../../../parser';

export class SnowWarInitArenaEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, SnowWarInitArenaParser);
    }

    public getParser(): SnowWarInitArenaParser
    {
        return this.parser as SnowWarInitArenaParser;
    }
}
