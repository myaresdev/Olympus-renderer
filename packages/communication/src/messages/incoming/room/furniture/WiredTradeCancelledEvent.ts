import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { WiredTradeCancelledMessageParser } from '../../../parser';

export class WiredTradeCancelledEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, WiredTradeCancelledMessageParser);
    }

    public getParser(): WiredTradeCancelledMessageParser
    {
        return this.parser as WiredTradeCancelledMessageParser;
    }
}
