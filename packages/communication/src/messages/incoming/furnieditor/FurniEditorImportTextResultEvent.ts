import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { FurniEditorImportTextResultMessageParser } from '../../parser';

export class FurniEditorImportTextResultEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, FurniEditorImportTextResultMessageParser);
    }

    public getParser(): FurniEditorImportTextResultMessageParser
    {
        return this.parser as FurniEditorImportTextResultMessageParser;
    }
}
