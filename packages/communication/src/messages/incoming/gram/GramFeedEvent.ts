import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { GramFeedParser } from '../../parser';

export class GramFeedEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, GramFeedParser);
    }

    public getParser(): GramFeedParser
    {
        return this.parser as GramFeedParser;
    }
}
