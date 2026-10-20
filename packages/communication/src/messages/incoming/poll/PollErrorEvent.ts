import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { PollErrorParser } from '../../parser';

export class PollErrorEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, PollErrorParser);
    }

    public getParser(): PollErrorParser
    {
        return this.parser as PollErrorParser;
    }
}
