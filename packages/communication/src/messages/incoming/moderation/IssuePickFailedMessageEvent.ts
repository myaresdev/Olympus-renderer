import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { IssuePickFailedMessageParser } from '../../parser';

export class IssuePickFailedMessageEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, IssuePickFailedMessageParser);
    }

    public getParser(): IssuePickFailedMessageParser
    {
        return this.parser as IssuePickFailedMessageParser;
    }
}
