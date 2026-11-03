import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { GramPostUpdateParser } from '../../parser';

export class GramPostUpdateEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, GramPostUpdateParser);
    }

    public getParser(): GramPostUpdateParser
    {
        return this.parser as GramPostUpdateParser;
    }
}
