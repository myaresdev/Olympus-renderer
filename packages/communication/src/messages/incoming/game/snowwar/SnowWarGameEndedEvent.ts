import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { SnowWarGameEndedParser } from '../../../parser';

export class SnowWarGameEndedEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, SnowWarGameEndedParser);
    }

    public getParser(): SnowWarGameEndedParser
    {
        return this.parser as SnowWarGameEndedParser;
    }
}
