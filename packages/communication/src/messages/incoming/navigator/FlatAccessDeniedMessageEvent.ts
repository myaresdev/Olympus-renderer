import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { FlatAccessDeniedMessageParser } from '../../parser';

export class FlatAccessDeniedMessageEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, FlatAccessDeniedMessageParser);
    }

    public getParser(): FlatAccessDeniedMessageParser
    {
        return this.parser as FlatAccessDeniedMessageParser;
    }
}
