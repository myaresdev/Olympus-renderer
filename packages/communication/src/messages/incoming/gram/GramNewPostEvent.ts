import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { GramNewPostParser } from '../../parser';

export class GramNewPostEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, GramNewPostParser);
    }

    public getParser(): GramNewPostParser
    {
        return this.parser as GramNewPostParser;
    }
}
