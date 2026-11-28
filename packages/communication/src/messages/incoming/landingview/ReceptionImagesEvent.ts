import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { ReceptionImagesParser } from '../../parser';

export class ReceptionImagesEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, ReceptionImagesParser);
    }

    public getParser(): ReceptionImagesParser
    {
        return this.parser as ReceptionImagesParser;
    }
}
