import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { WheelRecentWinsParser } from '../../parser';

export class WheelRecentWinsEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, WheelRecentWinsParser);
    }

    public getParser(): WheelRecentWinsParser
    {
        return this.parser as WheelRecentWinsParser;
    }
}
