import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { FavouriteChangedMessageParser } from '../../parser';

export class FavouriteChangedEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, FavouriteChangedMessageParser);
    }

    public getParser(): FavouriteChangedMessageParser
    {
        return this.parser as FavouriteChangedMessageParser;
    }
}
