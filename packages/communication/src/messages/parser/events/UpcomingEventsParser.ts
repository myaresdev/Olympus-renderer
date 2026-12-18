import { IMessageDataWrapper, IMessageParser } from '@olympus/api';
import { IScheduledEvent, readScheduledEvent } from './ScheduledEvent';

export class UpcomingEventsParser implements IMessageParser
{
    private _serverNow: number = 0;
    private _events: IScheduledEvent[] = [];

    public flush(): boolean
    {
        this._serverNow = 0;
        this._events = [];

        return true;
    }

    public parse(wrapper: IMessageDataWrapper): boolean
    {
        if(!wrapper) return false;

        this._serverNow = wrapper.readInt();

        const count = wrapper.readInt();

        for(let i = 0; i < count; i++) this._events.push(readScheduledEvent(wrapper));

        return true;
    }

    // server clock when the list was sent, unix seconds
    public get serverNow(): number { return this._serverNow; }
    public get events(): IScheduledEvent[] { return this._events; }
}
