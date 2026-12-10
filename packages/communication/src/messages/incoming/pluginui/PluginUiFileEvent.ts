import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { PluginUiFileParser } from '../../parser';

export class PluginUiFileEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, PluginUiFileParser);
    }

    public getParser(): PluginUiFileParser
    {
        return this.parser as PluginUiFileParser;
    }
}
