import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { ReceptionImageResultParser } from '../../parser';

export class ReceptionImageResultEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, ReceptionImageResultParser);
    }

    public getParser(): ReceptionImageResultParser
    {
        return this.parser as ReceptionImageResultParser;
    }
}
