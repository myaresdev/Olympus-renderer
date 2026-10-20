import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { SnowWarQueuePositionParser } from '../../../parser';

export class SnowWarQueuePositionEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, SnowWarQueuePositionParser);
    }

    public getParser(): SnowWarQueuePositionParser
    {
        return this.parser as SnowWarQueuePositionParser;
    }
}
