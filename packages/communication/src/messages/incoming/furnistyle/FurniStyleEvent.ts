import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { FurniStyleParser } from '../../parser';

export class FurniStyleEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, FurniStyleParser);
    }

    public getParser(): FurniStyleParser
    {
        return this.parser as FurniStyleParser;
    }
}
