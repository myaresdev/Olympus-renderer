import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { EventsScheduleParser } from '../../parser';

export class EventsScheduleEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, EventsScheduleParser);
    }

    public getParser(): EventsScheduleParser
    {
        return this.parser as EventsScheduleParser;
    }
}
