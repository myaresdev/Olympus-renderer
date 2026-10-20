import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { HousekeepingUserDetailParser } from '../../parser';

export class HousekeepingUserDetailEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, HousekeepingUserDetailParser);
    }

    public getParser(): HousekeepingUserDetailParser
    {
        return this.parser as HousekeepingUserDetailParser;
    }
}
