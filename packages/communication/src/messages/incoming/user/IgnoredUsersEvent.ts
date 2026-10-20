import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { IgnoredUsersParser } from '../../parser';

export class IgnoredUsersEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, IgnoredUsersParser);
    }

    public getParser(): IgnoredUsersParser
    {
        return this.parser as IgnoredUsersParser;
    }
}
