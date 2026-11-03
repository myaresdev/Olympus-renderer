import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { GramPhotosParser } from '../../parser';

export class GramPhotosEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, GramPhotosParser);
    }

    public getParser(): GramPhotosParser
    {
        return this.parser as GramPhotosParser;
    }
}
