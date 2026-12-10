import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { PluginUiModulesParser } from '../../parser';

export class PluginUiModulesEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, PluginUiModulesParser);
    }

    public getParser(): PluginUiModulesParser
    {
        return this.parser as PluginUiModulesParser;
    }
}
