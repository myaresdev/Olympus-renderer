import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { CustomBadgeTextsParser } from '../../parser';

export class CustomBadgeTextsEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, CustomBadgeTextsParser);
    }

    public getParser(): CustomBadgeTextsParser
    {
        return this.parser as CustomBadgeTextsParser;
    }
}
