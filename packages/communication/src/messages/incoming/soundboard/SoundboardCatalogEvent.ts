import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { SoundboardCatalogParser } from '../../parser';

export class SoundboardCatalogEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, SoundboardCatalogParser);
    }

    public getParser(): SoundboardCatalogParser
    {
        return this.parser as SoundboardCatalogParser;
    }
}
