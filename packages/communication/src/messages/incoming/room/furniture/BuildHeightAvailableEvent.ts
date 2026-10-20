import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { BuildHeightAvailableParser } from '../../../parser';

export class BuildHeightAvailableEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, BuildHeightAvailableParser);
    }

    public getParser(): BuildHeightAvailableParser
    {
        return this.parser as BuildHeightAvailableParser;
    }
}
