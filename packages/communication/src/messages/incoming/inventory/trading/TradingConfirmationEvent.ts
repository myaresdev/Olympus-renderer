import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { TradingConfirmationParser } from '../../../parser';

export class TradingConfirmationEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, TradingConfirmationParser);
    }

    public getParser(): TradingConfirmationParser
    {
        return this.parser as TradingConfirmationParser;
    }
}
