import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { PluginUiMessageParser } from '../../parser';

export class PluginUiMessageEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, PluginUiMessageParser);
    }

    public getParser(): PluginUiMessageParser
    {
        return this.parser as PluginUiMessageParser;
    }
}
