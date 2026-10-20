import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { WiredChestTransactionDetailsMessageParser } from '../../../parser';

export class WiredChestTransactionDetailsEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, WiredChestTransactionDetailsMessageParser);
    }

    public getParser(): WiredChestTransactionDetailsMessageParser
    {
        return this.parser as WiredChestTransactionDetailsMessageParser;
    }
}
