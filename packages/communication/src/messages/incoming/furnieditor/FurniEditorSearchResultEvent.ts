import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { FurniEditorSearchResultMessageParser } from '../../parser';

export class FurniEditorSearchResultEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, FurniEditorSearchResultMessageParser);
    }

    public getParser(): FurniEditorSearchResultMessageParser
    {
        return this.parser as FurniEditorSearchResultMessageParser;
    }
}
