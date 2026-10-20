import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { SnowWarPlayerExitedArenaParser } from '../../../parser';

export class SnowWarPlayerExitedArenaEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, SnowWarPlayerExitedArenaParser);
    }

    public getParser(): SnowWarPlayerExitedArenaParser
    {
        return this.parser as SnowWarPlayerExitedArenaParser;
    }
}
