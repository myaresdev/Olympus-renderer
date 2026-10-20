import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { SnowWarOnStageRunningParser } from '../../../parser';

export class SnowWarOnStageRunningEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, SnowWarOnStageRunningParser);
    }

    public getParser(): SnowWarOnStageRunningParser
    {
        return this.parser as SnowWarOnStageRunningParser;
    }
}
