import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { UpcomingEventsParser } from '../../parser';

export class UpcomingEventsEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, UpcomingEventsParser);
    }

    public getParser(): UpcomingEventsParser
    {
        return this.parser as UpcomingEventsParser;
    }
}
