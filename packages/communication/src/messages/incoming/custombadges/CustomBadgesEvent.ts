import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { CustomBadgesParser } from '../../parser';

export class CustomBadgesEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, CustomBadgesParser);
    }

    public getParser(): CustomBadgesParser
    {
        return this.parser as CustomBadgesParser;
    }
}
