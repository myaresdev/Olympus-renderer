import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { ConfInvisStateMessageParser } from '../../../parser';

export class ConfInvisStateMessageEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, ConfInvisStateMessageParser);
    }

    public getParser(): ConfInvisStateMessageParser
    {
        return this.parser as ConfInvisStateMessageParser;
    }
}
