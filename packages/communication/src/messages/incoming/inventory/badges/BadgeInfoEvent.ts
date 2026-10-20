import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { BadgeInfoParser } from '../../../parser';

export class BadgeInfoEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, BadgeInfoParser);
    }

    public getParser(): BadgeInfoParser
    {
        return this.parser as BadgeInfoParser;
    }
}
