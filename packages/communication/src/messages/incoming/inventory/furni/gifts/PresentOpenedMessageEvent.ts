import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { PresentOpenedMessageParser } from '../../../../parser';

export class PresentOpenedMessageEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, PresentOpenedMessageParser);
    }

    public getParser(): PresentOpenedMessageParser
    {
        return this.parser as PresentOpenedMessageParser;
    }
}
