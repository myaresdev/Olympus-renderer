import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { BadgeAdminResultParser } from '../../../parser';

export class BadgeAdminResultEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, BadgeAdminResultParser);
    }

    public getParser(): BadgeAdminResultParser
    {
        return this.parser as BadgeAdminResultParser;
    }
}
