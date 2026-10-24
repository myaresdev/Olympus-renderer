import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { CustomBadgeResultParser } from '../../parser';

export class CustomBadgeResultEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, CustomBadgeResultParser);
    }

    public getParser(): CustomBadgeResultParser
    {
        return this.parser as CustomBadgeResultParser;
    }
}
