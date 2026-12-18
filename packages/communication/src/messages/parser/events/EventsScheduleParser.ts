import { IMessageDataWrapper, IMessageParser } from '@olympus/api';
import { IScheduledEvent, readScheduledEvent } from './ScheduledEvent';

export class EventsScheduleParser implements IMessageParser
{
    private _from: number = 0;
    private _canManage: boolean = false;
    private _requestCount: number = 0;
    private _hasRequested: boolean = false;
    private _events: IScheduledEvent[] = [];

    public flush(): boolean
    {
        this._from = 0;
        this._canManage = false;
        this._requestCount = 0;
        this._hasRequested = false;
        this._events = [];

        return true;
    }

    public parse(wrapper: IMessageDataWrapper): boolean
    {
        if(!wrapper) return false;

        this._from = wrapper.readInt();
        this._canManage = wrapper.readBoolean();
        this._requestCount = wrapper.readInt();
        this._hasRequested = wrapper.readBoolean();

        const count = wrapper.readInt();

        for(let i = 0; i < count; i++) this._events.push(readScheduledEvent(wrapper));

        return true;
    }

    // start of the day the schedule was asked for, unix seconds
    public get from(): number { return this._from; }
    public get canManage(): boolean { return this._canManage; }
    public get requestCount(): number { return this._requestCount; }
    public get hasRequested(): boolean { return this._hasRequested; }
    public get events(): IScheduledEvent[] { return this._events; }
}
