import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { BadgeAdminPageParser } from '../../../parser';

export class BadgeAdminPageEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, BadgeAdminPageParser);
    }

    public getParser(): BadgeAdminPageParser
    {
        return this.parser as BadgeAdminPageParser;
    }
}
