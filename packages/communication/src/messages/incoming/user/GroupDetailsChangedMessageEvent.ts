import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { GroupDetailsChangedMessageParser } from '../../parser';

export class GroupDetailsChangedMessageEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, GroupDetailsChangedMessageParser);
    }

    public getParser(): GroupDetailsChangedMessageParser
    {
        return this.parser as GroupDetailsChangedMessageParser;
    }
}
