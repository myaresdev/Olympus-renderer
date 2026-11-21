import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { EmuStatsParser } from '../../parser';

export class EmuStatsEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, EmuStatsParser);
    }

    public getParser(): EmuStatsParser
    {
        return this.parser as EmuStatsParser;
    }
}
