import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { DiscordLinkStatusParser } from '../../parser';

export class DiscordLinkStatusEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, DiscordLinkStatusParser);
    }

    public getParser(): DiscordLinkStatusParser
    {
        return this.parser as DiscordLinkStatusParser;
    }
}
