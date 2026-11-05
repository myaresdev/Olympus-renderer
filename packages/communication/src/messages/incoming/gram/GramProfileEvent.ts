import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { GramProfileParser } from '../../parser';

export class GramProfileEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, GramProfileParser);
    }

    public getParser(): GramProfileParser
    {
        return this.parser as GramProfileParser;
    }
}
