import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { WiredFurniMoveStyleParser } from '../../parser';

export class WiredFurniMoveStyleEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, WiredFurniMoveStyleParser);
    }

    public getParser(): WiredFurniMoveStyleParser
    {
        return this.parser as WiredFurniMoveStyleParser;
    }
}
