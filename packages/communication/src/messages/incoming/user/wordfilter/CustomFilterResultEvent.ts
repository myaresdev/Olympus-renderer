import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { CustomFilterResultParser } from '../../../parser';

export class CustomFilterResultEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, CustomFilterResultParser);
    }

    public getParser(): CustomFilterResultParser
    {
        return this.parser as CustomFilterResultParser;
    }
}
