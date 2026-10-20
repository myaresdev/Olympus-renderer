import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { ChestFurniChunkMessageParser } from '../../../parser';

export class ChestFurniChunkEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, ChestFurniChunkMessageParser);
    }

    public getParser(): ChestFurniChunkMessageParser
    {
        return this.parser as ChestFurniChunkMessageParser;
    }
}
