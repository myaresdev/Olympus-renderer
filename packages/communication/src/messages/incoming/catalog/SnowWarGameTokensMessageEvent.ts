import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { SnowWarGameTokensMessageParser } from '../../parser';

export class SnowWarGameTokensMessageEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, SnowWarGameTokensMessageParser);
    }

    public getParser(): SnowWarGameTokensMessageParser
    {
        return this.parser as SnowWarGameTokensMessageParser;
    }
}
