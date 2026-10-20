import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { WiredTradeOpenMessageParser } from '../../../parser';

export class WiredTradeOpenEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, WiredTradeOpenMessageParser);
    }

    public getParser(): WiredTradeOpenMessageParser
    {
        return this.parser as WiredTradeOpenMessageParser;
    }
}
