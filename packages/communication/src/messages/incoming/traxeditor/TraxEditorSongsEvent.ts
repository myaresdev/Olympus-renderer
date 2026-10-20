import { IMessageEvent } from '@olympus/api';
import { MessageEvent } from '@olympus/events';
import { TraxEditorSongsParser } from '../../parser';

export class TraxEditorSongsEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, TraxEditorSongsParser);
    }

    public getParser(): TraxEditorSongsParser
    {
        return this.parser as TraxEditorSongsParser;
    }
}
