import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { HousekeepingDashboardParser } from '../../parser';

export class HousekeepingDashboardEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, HousekeepingDashboardParser);
    }

    public getParser(): HousekeepingDashboardParser
    {
        return this.parser as HousekeepingDashboardParser;
    }
}
