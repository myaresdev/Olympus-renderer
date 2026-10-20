import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { ItemDataUpdateMessageParser } from '../../../parser';

export class ItemDataUpdateMessageEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, ItemDataUpdateMessageParser);
    }

    public getParser(): ItemDataUpdateMessageParser
    {
        return this.parser as ItemDataUpdateMessageParser;
    }
}
