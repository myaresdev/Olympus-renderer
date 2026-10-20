import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { SnowWarUserChatParser } from '../../../parser';

export class SnowWarUserChatEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, SnowWarUserChatParser);
    }

    public getParser(): SnowWarUserChatParser
    {
        return this.parser as SnowWarUserChatParser;
    }
}
