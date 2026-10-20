import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { NavigatorCollapsedParser } from '../../parser';

export class NavigatorCollapsedEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, NavigatorCollapsedParser);
    }

    public getParser(): NavigatorCollapsedParser
    {
        return this.parser as NavigatorCollapsedParser;
    }
}
