import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { GramCommentsParser } from '../../parser';

export class GramCommentsEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, GramCommentsParser);
    }

    public getParser(): GramCommentsParser
    {
        return this.parser as GramCommentsParser;
    }
}
