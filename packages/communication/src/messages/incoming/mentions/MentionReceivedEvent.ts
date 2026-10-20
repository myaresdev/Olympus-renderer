import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { MentionReceivedParser } from '../../parser';

export class MentionReceivedEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, MentionReceivedParser);
    }

    public getParser(): MentionReceivedParser
    {
        return this.parser as MentionReceivedParser;
    }
}
